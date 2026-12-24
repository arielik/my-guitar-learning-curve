import { hzOf } from '../score';

/** How a string is stopped while it sounds. */
export type Damping = 'open' | 'palm' | 'dead';
/** Where along the string the pickup listens. */
export type Pickup = 'neck' | 'bridge';

export interface StringOptions {
  damping?: Damping;
  /** Set in motion by the fretting hand (hammer-on, pull-off, slide), so without a pick attack. */
  soft?: boolean;
  pickup?: Pickup;
  /** A humbucker listens at two places side by side, which rounds off the top. */
  double?: boolean;
}

/** Repeatable noise, so the same note always sounds the same. */
function noise(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1;
  };
}

const PICK_AT = 0.13;
const PICKUP_AT: Record<Pickup, number> = { neck: 0.24, bridge: 0.07 };

/**
 * Karplus-Strong: a burst of noise runs round a delay line one period long, and a gentle low-pass
 * in the loop makes the high harmonics die first, as they do on a real string.
 */
export function renderString(midi: number, sampleRate: number, seconds: number, options: StringOptions = {}): Float32Array<ArrayBuffer> {
  const { damping = 'open', soft = false, pickup = 'bridge', double = false } = options;
  const period = sampleRate / hzOf(midi);
  const out = new Float32Array(Math.ceil(seconds * sampleRate));

  // Time for the note to fall by 60 dB. Thick strings ring longer.
  const open = Math.max(2.2, 9 - (midi - 40) * 0.14);
  const fall = damping === 'dead' ? 0.05 : damping === 'palm' ? 0.42 : open;
  const smooth = damping === 'open' ? 0.18 : 0.5;
  const loss = 0.001 ** (period / sampleRate / fall);

  // The filter delays the loop by `smooth` samples. An all-pass adds the missing fraction, so the note is in tune.
  let whole = Math.floor(period - smooth);
  let part = period - smooth - whole;
  if (part < 0.1) {
    whole -= 1;
    part += 1;
  }
  const allpass = (1 - part) / (1 + part);

  const random = noise(midi * 7919 + 17);
  const brightness = soft ? 0.12 : damping === 'open' ? 0.62 : 0.34;
  const burst = new Float32Array(whole);
  let low = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < whole; i++) burst[i] = low += brightness * (random() - low);
  const pick = Math.max(1, Math.round(whole * PICK_AT));
  const line = burst.map((value, i) => value - burst[(i - pick + whole) % whole]);
  const mean = line.reduce((sum, value) => sum + value, 0) / whole;
  for (let i = 0; i < whole; i++) line[i] -= mean;

  let at = 0;
  let before = 0;
  let allIn = 0;
  let allOut = 0;
  for (let i = 0; i < out.length; i++) {
    const value = line[at];
    out[i] = value;
    const filtered = loss * ((1 - smooth) * value + smooth * before);
    before = value;
    allOut = allpass * filtered + allIn - allpass * allOut;
    allIn = filtered;
    line[at] = allOut;
    at = at + 1 === whole ? 0 : at + 1;
  }

  // A pickup hears nothing from harmonics that stand still above it.
  const gap = Math.max(1, Math.round(period * PICKUP_AT[pickup] * 2));
  const second = double ? Math.round(period * (PICKUP_AT[pickup] + 0.045) * 2) : gap;
  for (let i = out.length - 1; i >= second; i--) out[i] = out[i] - 0.375 * (out[i - gap] + out[i - second]);

  let peak = 0;
  for (const value of out) peak = Math.max(peak, Math.abs(value));
  const level = (soft ? 0.55 : damping === 'dead' ? 0.6 : damping === 'palm' ? 0.95 : 0.85) / (peak || 1);
  const attack = soft ? 0.006 * sampleRate : 0.0008 * sampleRate;
  const fade = Math.min(0.25 * sampleRate, out.length / 4);
  for (let i = 0; i < out.length; i++) {
    out[i] *= level * Math.min(1, i / attack) * Math.min(1, (out.length - i) / fade);
  }
  return out;
}
