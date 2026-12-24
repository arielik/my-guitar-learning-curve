import { settings, type Tone } from '../settings';
import { renderString, type Damping, type Pickup } from './string';

export interface Voice {
  /** Seconds on the audio clock. */
  when: number;
  stop(at?: number): void;
}

export interface PluckOptions {
  /** Audio-clock time. Now, when left out. */
  when?: number;
  duration?: number;
  damping?: Damping;
  soft?: boolean;
  accent?: boolean;
  pickup?: Pickup;
  /** Humbucker instead of single-coil. */
  double?: boolean;
  tone?: Tone;
  /** Glide into the note from this pitch. */
  slideFrom?: number;
  bend?: number;
  vibrato?: boolean;
  /** 0 to 1, on top of the usual level. */
  gain?: number;
  /** Tone knob, 0 (dark) to 1 (open). */
  knob?: number;
}

interface Rig {
  ctx: AudioContext;
  master: GainNode;
  amps: Record<Tone, GainNode>;
  clicks: GainNode;
}

const curve = (() => {
  const points = new Float32Array(2049);
  for (let i = 0; i < points.length; i++) {
    const x = (i / 1024 - 1) * 1.02;
    // Slightly lopsided, like a tube: it adds even harmonics as well as odd ones.
    points[i] = Math.tanh(x * 2.6 + 0.12) - Math.tanh(0.12);
  }
  return points;
})();

function filter(ctx: BaseAudioContext, type: BiquadFilterType, frequency: number, gain = 0, q = 0.7): BiquadFilterNode {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.gain.value = gain;
  node.Q.value = q;
  return node;
}

function gainOf(ctx: BaseAudioContext, value: number): GainNode {
  const node = ctx.createGain();
  node.gain.value = value;
  return node;
}

function chain(...nodes: AudioNode[]): void {
  for (let i = 1; i < nodes.length; i++) nodes[i - 1].connect(nodes[i]);
}

/** A small room, so notes do not stop against a wall. */
function room(ctx: BaseAudioContext): ConvolverNode {
  const node = ctx.createConvolver();
  const length = Math.floor(ctx.sampleRate * 0.5);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-7 * i) / length);
  }
  node.buffer = impulse;
  return node;
}

function build(): Rig {
  const ctx = new AudioContext({ latencyHint: 'interactive' });
  const master = gainOf(ctx, settings.get().volume);
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -10;
  limit.ratio.value = 8;
  limit.attack.value = 0.002;
  limit.release.value = 0.12;
  chain(master, limit, ctx.destination);

  const wet = gainOf(ctx, 0.16);
  const space = room(ctx);
  chain(space, wet, master);

  const clean = gainOf(ctx, 0.62);
  const cleanOut = filter(ctx, 'lowpass', 5200);
  chain(clean, filter(ctx, 'highpass', 70), filter(ctx, 'peaking', 2300, 4), cleanOut);
  cleanOut.connect(master);
  cleanOut.connect(space);

  const drive = gainOf(ctx, 2.6);
  const shaper = ctx.createWaveShaper();
  shaper.curve = curve;
  shaper.oversample = '4x';
  const driveOut = gainOf(ctx, 0.36);
  // The three filters after the shaper stand in for a guitar speaker, which hardly plays above 5 kHz.
  chain(drive, filter(ctx, 'highpass', 95), shaper, filter(ctx, 'highpass', 85), filter(ctx, 'peaking', 2600, 5), filter(ctx, 'lowpass', 4300), filter(ctx, 'lowpass', 4800), driveOut);
  driveOut.connect(master);
  driveOut.connect(space);

  const clicks = gainOf(ctx, 0.5);
  clicks.connect(master);
  return { ctx, master, amps: { clean, drive }, clicks };
}

let rig: Rig | null = null;
const buffers = new Map<string, AudioBuffer>();
const sounding = new Set<Voice>();

settings.subscribe(() => {
  if (rig) rig.master.gain.setTargetAtTime(settings.get().volume, rig.ctx.currentTime, 0.02);
});

function getRig(): Rig {
  rig ??= build();
  return rig;
}

/** Call from a tap or a key press: browsers keep sound off until then. */
export async function wake(): Promise<AudioContext> {
  const { ctx } = getRig();
  // Without this, an iPhone with its ring switch off plays nothing.
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session && session.type === 'auto') session.type = 'playback';
  if (ctx.state !== 'running') await ctx.resume();
  return ctx;
}

export const audioNow = () => rig?.ctx.currentTime ?? 0;
/** How far behind the clock the ears are, so that drawings can wait for the sound. */
export const audioLatency = () => (rig ? rig.ctx.outputLatency || rig.ctx.baseLatency || 0 : 0);

function bufferFor(ctx: BaseAudioContext, midi: number, seconds: number, damping: Damping, soft: boolean, pickup: Pickup, double: boolean): AudioBuffer {
  const length = damping === 'open' ? (seconds <= 1.6 ? 2 : seconds <= 3.6 ? 4 : 8) : 1;
  const key = `${midi}/${length}/${damping}/${soft}/${pickup}/${double}`;
  let buffer = buffers.get(key);
  if (!buffer) {
    const samples = renderString(midi, ctx.sampleRate, length, { damping, soft, pickup, double });
    buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buffer.copyToChannel(samples, 0);
    buffers.set(key, buffer);
  }
  return buffer;
}

export function pluck(midi: number, options: PluckOptions = {}): Voice {
  const { ctx, amps } = getRig();
  const { duration = 2, damping = 'open', soft = false, accent = false, pickup = 'bridge', double = false, slideFrom, bend, vibrato, gain = 1, knob = 1 } = options;
  const when = Math.max(options.when ?? 0, ctx.currentTime + 0.005);
  const source = ctx.createBufferSource();
  source.buffer = bufferFor(ctx, midi, duration, damping, soft, pickup, double);

  const rate = source.playbackRate;
  rate.setValueAtTime(1, when);
  if (slideFrom !== undefined && slideFrom !== midi) {
    rate.setValueAtTime(2 ** ((slideFrom - midi) / 12), when);
    rate.exponentialRampToValueAtTime(1, when + Math.min(0.09, duration / 2));
  }
  const bent = 2 ** ((bend ?? 0) / 12);
  if (bend) {
    rate.setValueAtTime(1, when + Math.min(0.06, duration / 6));
    rate.exponentialRampToValueAtTime(bent, when + Math.min(0.32, duration / 2));
  }
  if (vibrato) {
    const from = when + Math.min(0.36, duration * 0.55);
    const length = when + duration - from;
    if (length > 0.15) {
      const points = Math.max(16, Math.ceil(length * 60));
      const wave = Float32Array.from({ length: points }, (_, i) => {
        const time = (i / (points - 1)) * length;
        return bent * 2 ** ((Math.min(1, time * 3) * 0.32 * (1 - Math.cos(time * 2 * Math.PI * 5.2))) / 24);
      });
      rate.setValueCurveAtTime(wave, from, length);
    }
  }

  const envelope = gainOf(ctx, gain * (accent ? 1.25 : 1));
  const end = when + duration;
  envelope.gain.setValueAtTime(envelope.gain.value, when);
  envelope.gain.setTargetAtTime(0, end, 0.035);
  const amp = amps[options.tone ?? settings.get().tone];
  if (knob < 1) chain(source, filter(ctx, 'lowpass', 500 * 14 ** knob), envelope, amp);
  else chain(source, envelope, amp);
  source.start(when);
  source.stop(end + 0.3);

  const voice: Voice = {
    when,
    stop(at = ctx.currentTime) {
      envelope.gain.cancelScheduledValues(at);
      if (at <= when) source.stop();
      else {
        envelope.gain.setTargetAtTime(0, at, 0.02);
        source.stop(at + 0.15);
      }
    },
  };
  sounding.add(voice);
  source.onended = () => {
    envelope.disconnect();
    sounding.delete(voice);
  };
  return voice;
}

export function click(when: number, strong: boolean): Voice {
  const { ctx, clicks } = getRig();
  const at = Math.max(when, ctx.currentTime + 0.002);
  const tone = ctx.createOscillator();
  tone.type = 'triangle';
  tone.frequency.value = strong ? 1760 : 1175;
  const envelope = gainOf(ctx, 0);
  envelope.gain.setValueAtTime(strong ? 1 : 0.6, at);
  envelope.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
  chain(tone, envelope, clicks);
  tone.start(at);
  tone.stop(at + 0.06);
  const voice: Voice = {
    when: at,
    stop() {
      tone.stop();
    },
  };
  sounding.add(voice);
  tone.onended = () => {
    envelope.disconnect();
    sounding.delete(voice);
  };
  return voice;
}

/** Silences what is sounding, and cancels what has been scheduled. */
export function hush(): void {
  for (const voice of sounding) voice.stop();
}

/** For a tap on a string or a note: wakes the sound and plays now. */
export async function audition(midi: number | readonly number[], options: Omit<PluckOptions, 'when'> & { strum?: number } = {}): Promise<void> {
  const ctx = await wake();
  const { strum = 0.018, ...rest } = options;
  const all = typeof midi === 'number' ? [midi] : midi;
  all.forEach((pitch, i) => pluck(pitch, { ...rest, when: ctx.currentTime + 0.01 + i * strum }));
}

/** A short run of notes after a tap, each with its own delay in seconds, on the audio clock. */
export async function phrase(notes: readonly ({ midi: number; at: number } & Omit<PluckOptions, 'when'>)[]): Promise<void> {
  const ctx = await wake();
  const start = ctx.currentTime + 0.01;
  for (const { midi, at, ...options } of notes) pluck(midi, { ...options, when: start + at });
}
