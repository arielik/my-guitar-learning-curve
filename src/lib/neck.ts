import type { Note } from './score';

export const FINGER_COLORS = ['', '#5cc8ff', '#ffd166', '#ff8fb8', '#8fe388'];

export interface NeckView {
  /** First and last fret shown. 0 includes the nut and the open strings. */
  from: number;
  to: number;
}

export interface NeckGeometry {
  width: number;
  height: number;
  /** Height above string 1, where the fretting hand comes in. */
  top: number;
  gap: number;
  /** Middle of the space where a finger goes, or of the open-string column for fret 0. */
  spotX(fret: number): number;
  wireX(fret: number): number;
  stringY(string: number): number;
  hit(x: number, y: number): { string: number; fret: number } | null;
}

const OPEN_COLUMN = 38;

/** Frets get closer together towards the body, as on a real neck. Left-handed necks are mirrored here and nowhere else. */
export function neckGeometry(view: NeckView, width: number, options: { gap?: number; top?: number; mirrored?: boolean } = {}): NeckGeometry {
  const { gap = 26, top = 18, mirrored = false } = options;
  const first = Math.max(0, view.from - 1);
  const place = (fret: number) => 1 - 2 ** (-fret / 12);
  const left = view.from === 0 ? OPEN_COLUMN : 10;
  const right = width - 10;
  const scale = (right - left) / (place(view.to) - place(first));
  const flip = (x: number) => (mirrored ? width - x : x);
  const wire = (fret: number) => left + (place(fret) - place(first)) * scale;
  const spot = (fret: number) => (fret === 0 ? left / 2 : (wire(fret - 1) + wire(fret)) / 2);
  const stringY = (string: number) => top + gap * (string - 0.5);
  return {
    width,
    height: top + gap * 6 + 24,
    top,
    gap,
    wireX: (fret) => flip(wire(fret)),
    spotX: (fret) => flip(spot(fret)),
    stringY,
    hit(x, y) {
      const real = flip(x);
      const string = Math.floor((y - top) / gap) + 1;
      if (string < 1 || string > 6) return null;
      if (real < left) return view.from === 0 ? { string, fret: 0 } : null;
      for (let fret = Math.max(1, view.from); fret <= view.to; fret++) if (real <= wire(fret)) return { string, fret };
      return null;
    },
  };
}

/** The part of the neck a piece needs, never narrower than five frets. */
export function viewFor(notes: readonly Note[]): NeckView {
  const frets = notes.map((note) => note.fret).filter((fret) => fret > 0);
  if (!frets.length) return { from: 0, to: 5 };
  const low = Math.min(...frets);
  const high = Math.max(...frets);
  if (notes.some((note) => note.fret === 0) || low <= 2) return { from: 0, to: Math.max(5, high + 1) };
  const to = Math.min(24, Math.max(high + 1, low + 4));
  return { from: Math.max(1, Math.min(low - 1, to - 4)), to };
}

export interface Fingertip {
  string: number;
  fret: number;
  pressing: boolean;
}

/** Where each of the four fingers is, given the notes held down. Idle fingers hover over their own fret. */
export function handPose(notes: readonly Note[]): Fingertip[] | null {
  const held = notes.filter((note) => note.finger && note.fret > 0);
  if (!held.length) return null;
  const position = Math.max(1, Math.min(...held.map((note) => note.fret - note.finger! + 1)));
  const middle = held.reduce((sum, note) => sum + note.string, 0) / held.length;
  return [1, 2, 3, 4].map((finger) => {
    const mine = held.filter((note) => note.finger === finger);
    if (!mine.length) return { string: Math.max(0.6, middle - 1.6), fret: position + finger - 1, pressing: false };
    return { string: Math.max(...mine.map((note) => note.string)), fret: mine[0].fret, pressing: true };
  });
}
