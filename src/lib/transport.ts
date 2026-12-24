import { audioLatency, audioNow, click, pluck, wake, type Voice } from './audio/engine';
import { barTimes, beatGrid, groupByStart, has, midiOf, type Note, type Score } from './score';
import { createStore } from './store';

export interface TransportState {
  status: 'stopped' | 'counting' | 'playing';
  /** 0.4 to 1. */
  speed: number;
  loop: { from: number; to: number } | null;
  metronome: boolean;
  countIn: boolean;
  /** Turned off while a video provides the sound. */
  synth: boolean;
}

/** Something else that keeps time, such as a video. Times are score times. */
export interface ExternalClock {
  time(): number;
  play(): void;
  pause(): void;
  seek(time: number): void;
  setSpeed(speed: number): void;
}

type Event = { time: number } & ({ notes: Note[] } | { beat: 'strong' | 'weak' });
interface Stretch {
  /** Audio time at which `from` is heard. */
  at: number;
  from: number;
  to: number;
}

const AHEAD = 0.25;
/** A hidden page only gets one timer tick per second. */
const AHEAD_HIDDEN = 1.8;
const STRUM = 0.012;

/** Plays a score against the audio clock. Timers only fill the queue; they never decide when a note sounds. */
export class Transport {
  readonly score: Score;
  readonly bars: number[];
  readonly beats: number[];
  readonly state = createStore<TransportState>({ status: 'stopped', speed: 1, loop: null, metronome: false, countIn: true, synth: true });

  private events: Event[];
  private previousOnString = new Map<string, Note>();
  private at = 0;
  private stretches: Stretch[] = [];
  private next = 0;
  private done = false;
  private timer = 0;
  private voices: Voice[] = [];
  private external: ExternalClock | null = null;
  private countStart = 0;
  private run = 0;

  constructor(score: Score) {
    this.score = score;
    this.bars = barTimes(score);
    this.beats = beatGrid(score);
    const per = score.timeSignature[0];
    const beats = this.beats.filter((time) => time < score.length - 0.001);
    this.events = [
      ...beats.map((time, i): Event => ({ time, beat: i % per === 0 ? 'strong' : 'weak' })),
      ...groupByStart(score.notes).map((notes): Event => ({ time: notes[0].startTime, notes })),
    ].toSorted((a, b) => a.time - b.time);
    const last: Record<number, Note> = {};
    for (const note of score.notes) {
      if (last[note.string]) this.previousOnString.set(note.id, last[note.string]);
      last[note.string] = note;
    }
  }

  /** Where the music is now, in score seconds. */
  position(): number {
    if (this.external) return this.external.time();
    if (this.state.get().status === 'stopped') return this.at;
    const now = audioNow() - audioLatency();
    let current = this.stretches[0];
    for (const stretch of this.stretches) if (stretch.at <= now) current = stretch;
    if (!current) return this.at;
    return Math.min(current.to, current.from + Math.max(0, now - current.at) * this.state.get().speed);
  }

  /** Beats left before the music starts, or 0. */
  countdown(): number {
    if (this.state.get().status !== 'counting') return 0;
    const left = this.stretches[0].at - (audioNow() - audioLatency());
    const step = (this.stretches[0].at - this.countStart) / this.score.timeSignature[0];
    return Math.min(this.score.timeSignature[0], Math.max(1, Math.ceil(left / step)));
  }

  async play(): Promise<void> {
    if (this.state.get().status !== 'stopped') return;
    const { loop, countIn, speed } = this.state.get();
    const [from, to] = loop ? [loop.from, loop.to] : [0, this.score.length];
    if (this.at < from - 0.001 || this.at >= to - 0.01) this.at = from;
    if (this.external) {
      this.external.seek(this.at);
      this.external.setSpeed(speed);
      this.external.play();
      this.state.set({ status: 'playing' });
      this.startTimer();
      return;
    }
    const run = ++this.run;
    const ctx = await wake();
    if (run !== this.run) return;
    let start = ctx.currentTime + 0.08;
    this.voices = [];
    if (countIn) {
      const beats = this.score.timeSignature[0];
      const step = (this.beats[1] - this.beats[0]) / speed;
      this.countStart = start;
      for (let i = 0; i < beats; i++) this.voices.push(click(start + i * step, i === 0));
      start += beats * step;
    }
    this.lineUp(this.at, start);
    this.state.set({ status: countIn ? 'counting' : 'playing' });
    this.startTimer();
  }

  pause(): void {
    this.run++;
    if (this.state.get().status === 'stopped') return;
    this.at = this.position();
    this.halt();
  }

  toggle(): void {
    if (this.state.get().status === 'stopped') void this.play();
    else this.pause();
  }

  /** Moves the music. While stopped, `listen` plays the notes that were crossed, for scrubbing. */
  seek(time: number, listen = false): void {
    const target = Math.min(this.score.length, Math.max(0, time));
    const before = this.at;
    if (this.external) {
      this.at = target;
      this.external.seek(target);
      return;
    }
    if (this.state.get().status !== 'stopped') {
      this.relocate(target);
      return;
    }
    this.at = target;
    if (!listen || target === before) return;
    const [low, high] = target > before ? [before, target] : [target, before];
    const crossed = this.events.filter((event) => 'notes' in event && event.time > low - (target > before ? 0 : 0.0001) && event.time <= high);
    const last = target > before ? crossed[crossed.length - 1] : crossed[0];
    if (last && 'notes' in last) this.audition(last.notes);
  }

  audition(notes: readonly Note[]): void {
    void wake().then((ctx) => {
      for (const voice of this.voices) voice.stop();
      this.voices = [];
      this.sound(notes, ctx.currentTime + 0.01, 1, Infinity);
    });
  }

  setSpeed(speed: number): void {
    const position = this.position();
    this.state.set({ speed });
    if (this.external) this.external.setSpeed(speed);
    else if (this.state.get().status !== 'stopped') this.relocate(position);
  }

  setLoop(loop: TransportState['loop']): void {
    const position = this.position();
    this.state.set({ loop });
    const inside = !loop || (position >= loop.from - 0.001 && position < loop.to);
    if (this.state.get().status === 'stopped') {
      if (!inside) this.seek(loop.from);
    } else if (this.external) {
      if (!inside) this.external.seek(loop.from);
    } else this.relocate(inside ? position : loop.from);
  }

  /** Hands the time to a video, or takes it back. */
  follow(clock: ExternalClock | null): void {
    this.pause();
    this.external = clock;
  }

  /** The video was started or stopped with its own buttons. */
  reportExternal(playing: boolean): void {
    if (!this.external) return;
    if (playing) {
      this.state.set({ status: 'playing' });
      this.startTimer();
    } else {
      this.at = this.external.time();
      window.clearInterval(this.timer);
      this.state.set({ status: 'stopped' });
    }
  }

  dispose(): void {
    this.run++;
    this.halt();
  }

  private startTimer(): void {
    window.clearInterval(this.timer);
    this.timer = window.setInterval(() => this.pump(), 25);
    this.pump();
  }

  private halt(): void {
    window.clearInterval(this.timer);
    this.external?.pause();
    for (const voice of this.voices) voice.stop();
    this.voices = [];
    this.stretches = [];
    this.state.set({ status: 'stopped' });
  }

  private lineUp(position: number, at: number): void {
    const { loop } = this.state.get();
    const to = loop && position < loop.to ? loop.to : this.score.length;
    this.stretches = [{ at, from: position, to }];
    this.next = this.firstFrom(position);
    this.done = false;
  }

  private firstFrom(time: number): number {
    const index = this.events.findIndex((event) => event.time >= time - 0.001);
    return index < 0 ? this.events.length : index;
  }

  /** Carries on from another place, or at another speed, without a gap. */
  private relocate(position: number): void {
    const now = audioNow();
    const counting = this.state.get().status === 'counting';
    for (const voice of this.voices) voice.stop(now);
    this.voices = [];
    this.lineUp(position, now + 0.04);
    if (counting) this.state.set({ status: 'playing' });
    this.pump();
  }

  private pump(): void {
    const { speed, loop, metronome, synth, status } = this.state.get();
    if (this.external) {
      const time = this.external.time();
      if (loop && time >= loop.to) this.external.seek(loop.from);
      else if (time >= this.score.length) this.finish();
      return;
    }
    const now = audioNow();
    const horizon = now + (document.hidden ? AHEAD_HIDDEN : AHEAD);
    if (status === 'counting' && now - audioLatency() >= this.stretches[0].at) this.state.set({ status: 'playing' });

    while (!this.done) {
      const stretch = this.stretches[this.stretches.length - 1];
      const event = this.events[this.next];
      if (event && event.time < stretch.to - 0.001) {
        const when = stretch.at + (event.time - stretch.from) / speed;
        if (when > horizon) break;
        // After a long freeze, skip what is already past instead of playing it all at once.
        if (when > now - 0.05) {
          if ('notes' in event) {
            if (synth) this.sound(event.notes, when, speed, stretch.at + (stretch.to - stretch.from) / speed);
          } else if (metronome) this.voices.push(click(when, event.beat === 'strong'));
        }
        this.next++;
      } else {
        const end = stretch.at + (stretch.to - stretch.from) / speed;
        if (end > horizon) break;
        if (loop && stretch.to === loop.to) {
          this.stretches.push({ at: end, from: loop.from, to: loop.to });
          this.next = this.firstFrom(loop.from);
        } else this.done = true;
      }
    }
    // Keep the stretch that is being heard and any later ones.
    while (this.stretches.length > 1 && this.stretches[1].at <= now - audioLatency()) this.stretches.shift();
    this.voices = this.voices.filter((voice) => voice.when > now - 12);
    if (this.done) {
      const last = this.stretches[this.stretches.length - 1];
      if (now - audioLatency() >= last.at + (last.to - last.from) / speed) this.finish();
    }
  }

  private finish(): void {
    this.at = this.state.get().loop?.from ?? 0;
    this.halt();
  }

  private sound(notes: readonly Note[], when: number, speed: number, limit: number): void {
    const order = notes[0].pickDirection === 'up' ? notes.toReversed() : notes;
    order.forEach((note, i) => {
      const { midi } = this.score.tuning;
      const start = when + i * STRUM;
      const before = this.previousOnString.get(note.id);
      const legato = has(note, 'hammerOn') || has(note, 'pullOff') || has(note, 'slide');
      this.voices.push(
        pluck(midiOf(note.string, note.fret, midi) + (has(note, 'harmonic') ? 12 : 0), {
          when: start,
          duration: Math.max(0.05, Math.min(note.duration / speed, limit - start)),
          damping: has(note, 'deadNote') ? 'dead' : has(note, 'palmMute') ? 'palm' : 'open',
          soft: legato || has(note, 'harmonic'),
          accent: has(note, 'accent'),
          slideFrom: has(note, 'slide') && before ? midiOf(before.string, before.fret, midi) : undefined,
          bend: note.bendSemitones,
          vibrato: has(note, 'vibrato'),
          gain: notes.length > 2 ? 0.62 : notes.length === 2 ? 0.78 : 1,
        }),
      );
    });
  }
}
