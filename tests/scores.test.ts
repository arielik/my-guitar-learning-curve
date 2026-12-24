import { describe, expect, it } from 'vitest';
// @ts-expect-error A plain script, shared with the game.
import { validateScore } from '../shared/scripts/validate.mjs';
import { toAscii, toMidi } from '../src/lib/export';
import { barTimes, beatGrid, noteName, type Score } from '../src/lib/score';
import { scores } from '../src/lib/scores';
import { Timeline } from '../src/lib/timeline';
import { readScore } from '../src/lib/validateScore';
import { videoClock, videoIdOf, type YouTubePlayer } from '../src/lib/youtube';

const shared = validateScore as (score: unknown) => string[];
const song = scores['first-stage-song'];
const change = (edit: (score: Score) => void, from = song) => {
  const copy = structuredClone(from);
  edit(copy);
  return copy;
};

describe('importing a score', () => {
  it('accepts every shared exercise unchanged', async () => {
    for (const score of Object.values(scores)) expect(await readScore(JSON.stringify(score))).toEqual({ ok: true, score });
  });

  const broken: [string, Score][] = [
    ['string 7', change((s) => { s.notes[0].string = 7; })],
    ['an unknown field', change((s) => { (s as unknown as Record<string, unknown>).html = '<b>'; })],
    ['notes out of order', change((s) => { s.notes.reverse(); })],
    ['a repeated id', change((s) => { s.notes[1].id = s.notes[0].id; })],
    ['a finger on an open string', change((s) => { s.notes.find((n) => n.fret === 0)!.finger = 1; })],
    ['overlapping notes', change((s) => { s.notes[0].duration = 3; })],
    ['a bend without its size', change((s) => { s.notes[0].techniques = ['bend']; })],
    ['a pull-off from nowhere', change((s) => { s.notes[0].techniques = ['pullOff']; })],
    ['a note past the end', change((s) => { s.notes[s.notes.length - 1].duration = 60; })],
    ['a backwards section', change((s) => { s.sections![0].endTime = 0; })],
    ['beats that go back', change((s) => { s.beatTimes = [0, 1, 0.5]; })],
  ];
  it.each(broken)('refuses %s, as the shared validator does', async (_, score) => {
    expect(shared(score)).not.toEqual([]);
    expect(await readScore(JSON.stringify(score))).toMatchObject({ ok: false, reason: 'invalid' });
  });

  it('explains what is wrong with other files', async () => {
    expect(await readScore('hello')).toMatchObject({ reason: 'json' });
    expect(await readScore('null')).toMatchObject({ reason: 'invalid' });
    expect(await readScore(JSON.stringify({ ...song, schemaVersion: '2.0' }))).toMatchObject({ reason: 'version', detail: '2.0' });
    expect(await readScore(' '.repeat(4_000_001))).toMatchObject({ reason: 'big' });
  });
});

describe('exporting', () => {
  it('writes a readable text tab', () => {
    const lines = toAscii(scores['ode-to-joy'], 'es').split('\n');
    expect(lines[0]).toBe('Primera canción: Himno a la alegría');
    expect(lines.find((line) => line.startsWith('E '))).toContain('0-------0-------1-------3');
    expect(Math.max(...lines.slice(3, -3).map((line) => line.length))).toBeLessThanOrEqual(80);
  });

  it('keeps every note in the text tab', () => {
    for (const score of Object.values(scores)) {
      const rows = toAscii(score, 'en').split('\n').filter((line) => /^[A-G]♯? ?\|/.test(line));
      expect(rows.join('').slice(0).match(/\d+/g)?.length, score.id).toBe(score.notes.length);
    }
  });

  it('writes MIDI with every note, in order, on time', () => {
    const bytes = toMidi(song);
    expect(String.fromCharCode(...bytes.slice(0, 4), ...bytes.slice(14, 18))).toBe('MThdMTrk');
    let at = 22;
    let tick = 0;
    let status = 0;
    const starts: number[] = [];
    const read = () => {
      let value = 0;
      for (;;) {
        const byte = bytes[at++];
        value = (value << 7) | (byte & 0x7f);
        if (byte < 0x80) return value;
      }
    };
    while (at < bytes.length) {
      tick += read();
      status = bytes[at++];
      if (status === 0xff) {
        at++;
        const size = read();
        at += size;
      } else {
        if (status >> 4 === 9) starts.push(tick);
        at += status >> 4 === 0xc ? 1 : 2;
      }
    }
    expect(at).toBe(bytes.length);
    expect(starts).toHaveLength(song.notes.length);
    song.notes.forEach((note, i) => expect(starts[i]).toBeCloseTo((note.startTime * song.bpm * 480) / 60, 0));
    expect(tick).toBe((song.length * song.bpm * 480) / 60);
  });
});

describe('time', () => {
  it('finds the bars, also when the tempo drifts', () => {
    expect(barTimes(song)).toHaveLength(17);
    const drifting = change((s) => { s.beatTimes = [0, 0.9, 1.9, 2.8, 3.8, 4.8]; s.length = 7.8; }, scores['open-strings']);
    expect(beatGrid(drifting)).toEqual([0, 0.9, 1.9, 2.8, 3.8, 4.8, 5.8, 6.8, 7.8]);
    expect(barTimes(drifting)).toEqual([0, 3.8, 7.8]);
  });

  it('knows what is sounding and what comes next', () => {
    const line = new Timeline(scores['e-minor-chord']);
    expect(line.sounding(1)).toHaveLength(6);
    expect(line.indexAt(-1)).toBe(-1);
    expect(new Timeline(scores['open-strings']).held(0)).toEqual([]);
  });

  it('names notes the way each language does', () => {
    expect(noteName(40, 'en')).toBe('E');
    expect(noteName(40, 'es')).toBe('Mi (E)');
    expect(noteName(42, 'es')).toBe('Fa♯ (F♯)');
  });
});

describe('YouTube', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3', 'dQw4w9WgXcQ'], ['youtu.be/dQw4w9WgXcQ?si=x', 'dQw4w9WgXcQ'], ['https://youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://example.com/watch?v=dQw4w9WgXcQ', null], ['javascript:alert(1)', null], ['', null],
  ])('reads %s', (address, id) => expect(videoIdOf(address)).toBe(id));

  it('keeps score time and video time an offset apart', () => {
    let clock = 0;
    let time = 12;
    let rate = 1;
    const player = { getCurrentTime: () => time, getPlayerState: () => 1, getPlaybackRate: () => rate, setPlaybackRate: (value: number) => { rate = value; }, getAvailablePlaybackRates: () => [0.25, 0.5, 0.75, 1], seekTo: (value: number) => { time = value; } } as unknown as YouTubePlayer;
    const video = videoClock(player, () => 10, () => clock);
    expect(video.time()).toBeCloseTo(2);
    clock = 0.2;
    expect(video.time()).toBeCloseTo(2.2);
    video.setSpeed(0.6);
    expect(rate).toBe(0.5);
    video.seek(5);
    expect(time).toBe(15);
  });
});
