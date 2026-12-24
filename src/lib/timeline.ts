import { groupByStart, type Note, type Score } from './score';

/** Answers "what is sounding now?" and "what comes next?" quickly, for drawing. */
export class Timeline {
  readonly groups: Note[][];
  private readonly longest: number;

  constructor(score: Score) {
    this.groups = groupByStart(score.notes);
    this.longest = Math.max(0, ...score.notes.map((note) => note.duration));
  }

  /** Index of the last group that has started, or -1. */
  indexAt(time: number): number {
    let low = 0;
    let high = this.groups.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (this.groups[middle][0].startTime <= time + 0.002) low = middle + 1;
      else high = middle;
    }
    return low - 1;
  }

  sounding(time: number): Note[] {
    const notes: Note[] = [];
    for (let i = this.indexAt(time); i >= 0 && this.groups[i][0].startTime > time - this.longest - 0.01; i--) {
      for (const note of this.groups[i]) if (note.startTime + note.duration > time + 0.002) notes.push(note);
    }
    return notes;
  }

  /** What the fretting hand should hold: the notes sounding now, or it gets ready for the next ones. */
  held(time: number): readonly Note[] {
    const now = this.sounding(time).filter((note) => note.finger);
    if (now.length) return now;
    for (let i = this.indexAt(time) + 1; i < this.groups.length; i++) if (this.groups[i].some((note) => note.finger)) return this.groups[i];
    return [];
  }
}
