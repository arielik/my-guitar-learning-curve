import { barTimes, groupByStart, has, letterOf, midiOf, STRINGS, type Note, type Score } from './score';
import type { Lang } from './settings';

const LINE = 78;

function cellText(note: Note): string {
  const before = has(note, 'hammerOn') ? 'h' : has(note, 'pullOff') ? 'p' : has(note, 'slide') ? '/' : '';
  const fret = has(note, 'deadNote') ? 'x' : has(note, 'harmonic') ? `<${note.fret}>` : String(note.fret);
  return `${before}${fret}${has(note, 'bend') ? 'b' : ''}${has(note, 'vibrato') ? '~' : ''}`;
}

/** A text tab, one line per string. Times are rounded to sixteenth notes, which is as fine as text tab gets. */
export function toAscii(score: Score, lang: Lang): string {
  const words = lang === 'es'
    ? { tuning: 'Afinación', legend: 'h hammer-on, p pull-off, / slide, b bend, ~ vibrato, x nota muerta. v púa abajo, ^ púa arriba.' }
    : { tuning: 'Tuning', legend: 'h hammer-on, p pull-off, / slide, b bend, ~ vibrato, x dead note. v downstroke, ^ upstroke.' };
  const bars = barTimes(score);
  const perBar = Math.max(1, Math.round((score.timeSignature[0] * 16) / score.timeSignature[1]));
  const width = Math.max(2, ...score.notes.map((note) => cellText(note).length + 1));

  // cells[bar][step] holds, for each string, what to print there.
  const cells = Array.from({ length: bars.length - 1 }, () => Array.from({ length: perBar }, () => ({ text: {} as Record<number, string>, pick: '', muted: false })));
  const flat = cells.flat();
  for (const group of groupByStart(score.notes)) {
    const time = group[0].startTime;
    const bar = Math.max(0, bars.findLastIndex((start) => start <= time + 0.002 && start < score.length - 0.001));
    const step = Math.min(perBar - 1, Math.round(((time - bars[bar]) / (bars[bar + 1] - bars[bar])) * perBar));
    let at = bar * perBar + step;
    // Two fast notes that round to the same place on a string: the second takes the next free one.
    while (at < flat.length - 1 && group.some((note) => flat[at].text[note.string])) at++;
    for (const note of group) flat[at].text[note.string] = cellText(note);
    flat[at].pick = group[0].pickDirection === 'down' ? 'v' : group[0].pickDirection === 'up' ? '^' : '';
    flat[at].muted = group.every((note) => has(note, 'palmMute'));
  }

  const perLine = Math.max(1, Math.floor((LINE - 3) / (perBar * width + 2)));
  const out = [score.metadata.title[lang], ...(score.metadata.artist ? [score.metadata.artist] : []), `${words.tuning}: ${score.tuning.midi.toReversed().map(letterOf).join(' ')} · ${score.bpm} bpm · ${score.timeSignature.join('/')}`, ''];
  for (let first = 0; first < cells.length; first += perLine) {
    const line = cells.slice(first, first + perLine);
    const row = (left: string, fill: string, wall: string, cell: (step: (typeof flat)[number]) => string) =>
      left + line.map((bar) => wall + fill + bar.map((step) => cell(step).padEnd(width, fill)).join('')).join('') + wall;
    if (line.flat().some((step) => step.muted)) out.push(row('PM', ' ', ' ', (step) => (step.muted ? '.' : '')).trimEnd());
    for (const string of STRINGS) out.push(row(letterOf(score.tuning.midi[string - 1]).padEnd(2), '-', '|', (step) => step.text[string] ?? ''));
    out.push(row('  ', ' ', ' ', (step) => step.pick).trimEnd(), '');
  }
  return `${[...out, words.legend].join('\n')}\n`;
}

const TICKS = 480;

function variable(value: number): number[] {
  const bytes = [value & 0x7f];
  for (let rest = value >> 7; rest > 0; rest >>= 7) bytes.unshift((rest & 0x7f) | 0x80);
  return bytes;
}
const big = (value: number, size: number) => Array.from({ length: size }, (_, i) => (value >> (8 * (size - 1 - i))) & 0xff);

/** A standard MIDI file with one channel per string, so equal notes on two strings do not cut each other. */
export function toMidi(score: Score): Uint8Array<ArrayBuffer> {
  const tick = (seconds: number) => Math.round((seconds * score.bpm * TICKS) / 60);
  const title = [...new TextEncoder().encode(score.metadata.title.en)].slice(0, 120);
  const events: { at: number; order: number; bytes: number[] }[] = [
    { at: 0, order: 0, bytes: [0xff, 0x03, title.length, ...title] },
    { at: 0, order: 0, bytes: [0xff, 0x51, 3, ...big(Math.round(60_000_000 / score.bpm), 3)] },
    { at: 0, order: 0, bytes: [0xff, 0x58, 4, score.timeSignature[0], Math.log2(score.timeSignature[1]), 24, 8] },
    // 27 is "electric guitar (clean)".
    ...STRINGS.map((string) => ({ at: 0, order: 1, bytes: [0xc0 | (string - 1), 27] })),
  ];
  for (const note of score.notes) {
    const pitch = Math.min(127, midiOf(note.string, note.fret, score.tuning.midi));
    const channel = note.string - 1;
    const start = tick(note.startTime);
    const end = Math.max(start + 1, tick(note.startTime + note.duration));
    const velocity = has(note, 'accent') ? 115 : has(note, 'palmMute') || has(note, 'deadNote') ? 75 : 92;
    events.push({ at: start, order: 3, bytes: [0x90 | channel, pitch, velocity] }, { at: end, order: 2, bytes: [0x80 | channel, pitch, 0] });
  }
  events.sort((a, b) => a.at - b.at || a.order - b.order);
  const track: number[] = [];
  let now = 0;
  for (const event of events) {
    track.push(...variable(event.at - now), ...event.bytes);
    now = event.at;
  }
  track.push(...variable(Math.max(0, tick(score.length) - now)), 0xff, 0x2f, 0);
  return new Uint8Array([0x4d, 0x54, 0x68, 0x64, ...big(6, 4), ...big(0, 2), ...big(1, 2), ...big(TICKS, 2), 0x4d, 0x54, 0x72, 0x6b, ...big(track.length, 4), ...track]);
}

export function download(name: string, data: BlobPart, type: string): void {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
