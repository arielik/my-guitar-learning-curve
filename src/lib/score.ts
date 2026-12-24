/** The shared score format, version 1.0. The rules live in shared/README.md. */
export interface Localized {
  en: string;
  es: string;
}

export type Technique =
  | 'palmMute' | 'deadNote' | 'hammerOn' | 'pullOff' | 'slide'
  | 'bend' | 'vibrato' | 'letRing' | 'accent' | 'harmonic';

export interface Note {
  id: string;
  /** 1 is the thinnest string, 6 the thickest. */
  string: number;
  fret: number;
  /** Seconds from bar 1 beat 1 at 100% speed. */
  startTime: number;
  duration: number;
  finger?: number;
  pickDirection?: 'down' | 'up';
  techniques?: Technique[];
  bendSemitones?: number;
  confidence?: number;
}

export interface Section {
  id: string;
  name: Localized;
  startTime: number;
  endTime: number;
}

export interface Score {
  schemaVersion: string;
  id: string;
  metadata: {
    title: Localized;
    description?: Localized;
    artist?: string;
    difficulty?: number;
    source: 'exercise' | 'transcription' | 'user';
    license?: string;
  };
  youtube?: { videoId: string; offset: number };
  bpm: number;
  timeSignature: [number, number];
  beatTimes?: number[];
  tuning: { name: string; midi: number[] };
  length: number;
  sections?: Section[];
  chords?: { name: string; startTime: number; duration: number }[];
  notes: Note[];
  extensions?: Record<string, unknown>;
}

export const STANDARD_TUNING = [64, 59, 55, 50, 45, 40];
export const STRINGS = [1, 2, 3, 4, 5, 6];
/** What a tab prints at the left of each line, string 1 first. */
export const STRING_LABELS = ['E', 'B', 'G', 'D', 'A', 'E'];

export const midiOf = (string: number, fret: number, tuning: readonly number[] = STANDARD_TUNING) => tuning[string - 1] + fret;
export const hzOf = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const midiFromHz = (hz: number) => 69 + 12 * Math.log2(hz / 440);
export const has = (note: Note, technique: Technique) => note.techniques?.includes(technique) ?? false;

const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SPANISH: Record<string, string> = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };

/** Letter name, as tabs and tuners print it: "F#". */
export const letterOf = (midi: number) => SHARPS[((midi % 12) + 12) % 12].replace('#', '♯');

/** English: "E". Spanish: "Mi (E)", because people say Do Re Mi and every tuner says E. */
export function noteName(midi: number, lang: 'en' | 'es'): string {
  const letter = letterOf(midi);
  return lang === 'en' ? letter : `${SPANISH[letter[0]]}${letter.slice(1)} (${letter})`;
}

/** Seconds per beat of the time signature's lower number (an eighth in 6/8). */
export const beatSeconds = (score: Score) => (60 / score.bpm) * (4 / score.timeSignature[1]);

/** The start of every beat, up to and including the end of the score. */
export function beatGrid(score: Score): number[] {
  const step = beatSeconds(score);
  if (score.beatTimes) {
    const grid = [...score.beatTimes];
    const lastStep = grid[grid.length - 1] - grid[grid.length - 2];
    while (grid[grid.length - 1] + lastStep <= score.length + 0.001) grid.push(grid[grid.length - 1] + lastStep);
    return grid;
  }
  const count = Math.round(score.length / step);
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}

/** The start of every bar, and the end of the last one. */
export function barTimes(score: Score): number[] {
  const beats = beatGrid(score);
  const per = score.timeSignature[0];
  const bars = beats.filter((_, i) => i % per === 0 && beats[i] < score.length - 0.001);
  return [...bars, score.length];
}

/** Notes that start together, in playing order. */
export function groupByStart(notes: readonly Note[]): Note[][] {
  const groups: Note[][] = [];
  for (const note of notes) {
    const last = groups[groups.length - 1];
    if (last && last[0].startTime === note.startTime) last.push(note);
    else groups.push([note]);
  }
  return groups;
}

export const chordAt = (score: Score, time: number) =>
  score.chords?.find((chord) => time >= chord.startTime - 0.001 && time < chord.startTime + chord.duration - 0.001)?.name;

export const sectionAt = (score: Score, time: number) =>
  score.sections?.find((section) => time >= section.startTime - 0.001 && time < section.endTime - 0.001);
