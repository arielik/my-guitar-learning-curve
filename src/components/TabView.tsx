import { useEffect, useMemo, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { useI18n } from '../i18n';
import { useFrame, useWidth } from '../lib/hooks';
import { FINGER_COLORS } from '../lib/neck';
import { STRING_LABELS, has, type Note, type Score } from '../lib/score';
import { useSettings } from '../lib/settings';
import type { Timeline } from '../lib/timeline';
import type { Transport } from '../lib/transport';

interface Props {
  score: Score;
  transport: Transport;
  timeline: Timeline;
}

const ACCENT = { gold: '#ffc53d', cyan: '#3fe3ea', amber: '#ff8b3d' };
const MONO = '"JetBrains Mono Variable", ui-monospace, monospace';
const LABELS = 30;

function measure(width: number, score: Score, timeline: Timeline) {
  const small = width < 520;
  const gap = small ? 19 : 22;
  const beat = 60 / score.bpm;
  let closest = beat;
  for (let i = 1; i < timeline.groups.length; i++) closest = Math.min(closest, timeline.groups[i][0].startTime - timeline.groups[i - 1][0].startTime);
  const perBeat = Math.min(170, Math.max(small ? 58 : 78, 30 / (Math.max(0.04, closest) / beat)));
  const names = score.chords?.length || score.sections?.length;
  const top = names ? 46 : 26;
  return { small, gap, perSecond: perBeat / beat, playhead: LABELS + (width - LABELS) * (small ? 0.24 : 0.26), top, height: top + gap * 5 + 62 };
}

/** The scrolling tab. Drag to scrub, tap a note to hear it, arrow keys to step from note to note. */
export function TabView({ score, transport, timeline }: Props) {
  const { t, lang } = useI18n();
  const { accent } = useSettings();
  const [ref, width] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const layout = useMemo(() => measure(width, score, timeline), [width, score, timeline]);
  const drawn = useRef('');
  const drag = useRef<{ x: number; time: number; moved: boolean; resume: boolean } | null>(null);

  const describe = (bar: number, notes: readonly Note[]) =>
    `${t('player.barN', { n: bar })}. ${notes.map((note) => t('neck.spot', { string: note.string, fret: note.fret })).join('; ') || t('player.silence')}`;

  useEffect(() => {
    const node = canvas.current!;
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    node.width = Math.round(width * ratio);
    node.height = Math.round(layout.height * ratio);
    drawn.current = '';
    // The numbers use a web font: draw again once it is there.
    void document.fonts?.ready.then(() => {
      drawn.current = '';
    });
  }, [width, layout, accent, lang]);

  useFrame(() => {
    const node = canvas.current;
    const context = node?.getContext('2d');
    if (!node || !context) return;
    const time = transport.position();
    const { status, loop } = transport.state.get();
    const count = transport.countdown();
    const key = `${time.toFixed(4)}/${status}/${loop?.from}/${loop?.to}/${count}`;
    if (key === drawn.current) return;
    drawn.current = key;
    context.setTransform(node.width / width, 0, 0, node.width / width, 0, 0);
    draw(context, { score, transport, timeline, time, width, layout, accent: ACCENT[accent], lang, count, loop });

    const bar = transport.bars.findLastIndex((start) => start <= time + 0.002);
    const wrapper = box.current;
    if (wrapper && status === 'stopped') {
      wrapper.setAttribute('aria-valuenow', time.toFixed(2));
      wrapper.setAttribute('aria-valuetext', describe(Math.min(bar, transport.bars.length - 2) + 1, timeline.sounding(time)));
    }
  });

  const timeAt = (x: number) => transport.position() + (x - layout.playhead) / layout.perSecond;

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    drag.current = { x: event.clientX, time: transport.position(), moved: false, resume: false };
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    if (!from) return;
    const distance = event.clientX - from.x;
    if (!from.moved) {
      if (Math.abs(distance) < 6) return;
      from.moved = true;
      from.resume = transport.state.get().status !== 'stopped';
      if (from.resume) transport.pause();
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    transport.seek(from.time - distance / layout.perSecond, true);
  };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    drag.current = null;
    if (!from) return;
    if (from.moved) {
      if (from.resume) void transport.play();
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const time = timeAt(event.clientX - rect.left);
    const string = Math.round((event.clientY - rect.top - layout.top) / layout.gap) + 1;
    const near = score.notes.filter((note) => note.string === string && Math.abs(note.startTime - time) * layout.perSecond < 18);
    const note = near.toSorted((a, b) => Math.abs(a.startTime - time) - Math.abs(b.startTime - time))[0];
    if (transport.state.get().status !== 'stopped') {
      if (note) transport.seek(note.startTime);
      return;
    }
    if (note) {
      transport.seek(note.startTime);
      transport.audition([note]);
    } else transport.seek(time);
  };

  const onKey = (event: KeyboardEvent) => {
    const time = transport.position();
    const { groups } = timeline;
    let target: number | undefined;
    if (event.key === 'ArrowRight') target = groups.find((group) => group[0].startTime > time + 0.005)?.[0].startTime;
    else if (event.key === 'ArrowLeft') target = groups.findLast((group) => group[0].startTime < time - 0.005)?.[0].startTime;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = groups[groups.length - 1]?.[0].startTime;
    else if (event.key === 'Enter') target = time;
    else if (event.key === ' ') {
      event.preventDefault();
      transport.toggle();
      return;
    } else return;
    event.preventDefault();
    if (target === undefined) return;
    transport.seek(target);
    const here = groups[timeline.indexAt(target)];
    if (here && transport.state.get().status === 'stopped') transport.audition(here);
  };

  return (
    <div ref={(node) => { ref(node); box.current = node; }} className="w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
      role="slider" tabIndex={0} aria-label={t('player.tabLabel')} aria-valuemin={0} aria-valuemax={score.length} aria-valuenow={0}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} onKeyDown={onKey}>
      <canvas ref={canvas} style={{ width, height: layout.height }} className="block" />
    </div>
  );
}

interface Scene {
  score: Score;
  transport: Transport;
  timeline: Timeline;
  time: number;
  width: number;
  layout: ReturnType<typeof measure>;
  accent: string;
  lang: 'en' | 'es';
  count: number;
  loop: { from: number; to: number } | null;
}

function draw(c: CanvasRenderingContext2D, scene: Scene): void {
  const { score, transport, time, width, layout, accent, lang, count, loop } = scene;
  const { gap, perSecond, playhead, top, height, small } = layout;
  const x = (seconds: number) => playhead + (seconds - time) * perSecond;
  const y = (string: number) => top + (string - 1) * gap;
  const bottom = y(6);
  const from = time - (playhead - LABELS) / perSecond - 0.5;
  const to = time + (width - playhead) / perSecond + 0.5;
    c.clearRect(0, 0, width, height);
  c.textBaseline = 'middle';
  c.textAlign = 'center';

  if (loop) {
    c.fillStyle = accent;
    c.globalAlpha = 0.1;
    c.fillRect(x(loop.from), y(1) - gap / 2, (loop.to - loop.from) * perSecond, gap * 6);
    c.globalAlpha = 1;
  }

  // String lines, thicker towards string 6.
  for (let string = 1; string <= 6; string++) {
    c.fillStyle = '#5d5763';
    c.fillRect(LABELS, y(string) - (0.6 + string * 0.12) / 2, width - LABELS, 0.6 + string * 0.12);
  }

  // Bars and beats.
  const per = score.timeSignature[0];
  transport.beats.forEach((beat, i) => {
    if (beat < from || beat > to) return;
    const bar = i % per === 0 || beat >= score.length - 0.001;
    if (bar) {
      c.fillStyle = '#8d8681';
      c.fillRect(x(beat) - 12, y(1), 1.5, bottom - y(1));
      if (beat < score.length - 0.001) {
        c.font = `600 11px ${MONO}`;
        c.textAlign = 'left';
        c.fillText(String(Math.floor(i / per) + 1), x(beat) - 9, y(1) - 16);
        c.textAlign = 'center';
      }
    }
    if (beat >= score.length - 0.001) return;
    const next = transport.beats[i + 1] ?? beat;
    const on = time >= beat - 0.002 && time < next - 0.002;
    c.font = `${on ? 700 : 500} 12px ${MONO}`;
    c.fillStyle = on ? accent : '#8d8681';
    c.fillText(String((i % per) + 1), x(beat), bottom + 50);
  });

  for (const section of score.sections ?? []) {
    if (section.endTime < from || section.startTime > to) continue;
    c.font = '700 13px "Archivo Variable", sans-serif';
    c.textAlign = 'left';
    c.fillStyle = accent;
    // The name stays in sight while its section passes.
    const label = section.name[lang];
    const end = x(section.endTime) - c.measureText(label).width - 16;
    c.fillText(label, Math.min(Math.max(x(section.startTime) - 9, LABELS + 4), Math.max(end, x(section.startTime) - 9)), 9);
    c.textAlign = 'center';
  }
  for (const chord of score.chords ?? []) {
    if (chord.startTime < from || chord.startTime > to) continue;
    c.font = '800 14px "Archivo Variable", sans-serif';
    c.fillStyle = '#f1eadc';
    c.fillText(chord.name, x(chord.startTime) + 4, y(1) - (score.sections ? 14 : 24));
  }

  // Playhead.
  c.fillStyle = accent;
  c.globalAlpha = 0.85;
  c.fillRect(playhead - 1, y(1) - gap * 0.75, 2, gap * 6.5);
  c.globalAlpha = 1;

  const visible = score.notes.filter((note) => note.startTime + note.duration > from && note.startTime < to);
  const size = small ? 8.5 : 9.5;

  // Tails: how long each note rings.
  for (const note of visible) {
    if (has(note, 'deadNote')) continue;
    const start = x(note.startTime) + size;
    const end = x(note.startTime + note.duration) - 5;
    if (end <= start) continue;
    const on = time >= note.startTime - 0.002 && time < note.startTime + note.duration;
    c.fillStyle = on ? accent : has(note, 'palmMute') ? '#5d5763' : '#a9a8ad';
    c.globalAlpha = on ? 0.9 : 0.4;
    const thick = on ? 4 : 3;
    if (has(note, 'vibrato')) {
      c.beginPath();
      c.lineWidth = 2;
      c.strokeStyle = c.fillStyle;
      for (let px = start; px < end; px += 2) c.lineTo(px, y(note.string) + Math.sin((px - start) / 3.2) * 3.5);
      c.stroke();
    } else c.fillRect(start, y(note.string) - thick / 2, end - start, thick);
    c.globalAlpha = 1;
  }

  const last: Record<number, Note> = {};
  for (const note of score.notes) {
    const before = last[note.string];
    last[note.string] = note;
    if (!before || note.startTime > to || before.startTime < from) continue;
    const mark = has(note, 'hammerOn') ? 'h' : has(note, 'pullOff') ? 'p' : has(note, 'slide') ? '/' : '';
    if (!mark) continue;
    const a = x(before.startTime);
    const b = x(note.startTime);
    c.strokeStyle = '#f1eadc';
    c.lineWidth = 1.6;
    c.beginPath();
    if (mark === '/') {
      c.moveTo(a + size + 3, y(note.string) + 5);
      c.lineTo(b - size - 3, y(note.string) - 5);
    } else {
      c.moveTo(a, y(note.string) - size - 1);
      c.quadraticCurveTo((a + b) / 2, y(note.string) - size - 11, b, y(note.string) - size - 1);
    }
    c.stroke();
    if (mark !== '/') {
      c.fillStyle = '#f1eadc';
      c.font = `700 11px ${MONO}`;
      c.fillText(mark, (a + b) / 2, y(note.string) - size - 13);
    }
  }

  for (const note of visible) {
    const on = time >= note.startTime - 0.002 && time < note.startTime + note.duration - 0.002;
    const past = time >= note.startTime + note.duration - 0.002;
    const text = has(note, 'deadNote') ? 'x' : has(note, 'harmonic') ? `<${note.fret}>` : String(note.fret);
    const wide = Math.max(size, text.length * 4.4 + 3);
    const cx = x(note.startTime);
    const cy = y(note.string);
    c.globalAlpha = past ? 0.45 : 1;
    if (on) {
      c.fillStyle = accent;
      c.globalAlpha = 0.28;
      c.beginPath();
      c.roundRect(cx - wide - 5, cy - size - 5, (wide + 5) * 2, (size + 5) * 2, size + 5);
      c.fill();
      c.globalAlpha = 1;
    }
    c.fillStyle = on ? accent : '#17151a';
    c.beginPath();
    c.roundRect(cx - wide, cy - size, wide * 2, size * 2, size);
    c.fill();
    c.fillStyle = on ? '#17110a' : '#f1eadc';
    c.font = `700 ${small ? 13 : 14.5}px ${MONO}`;
    c.fillText(text, cx, cy + 0.5);
    if (note.confidence !== undefined && note.confidence < 0.6) {
      c.fillStyle = '#ff7b6b';
      c.fillText('?', cx + wide + 5, cy - 8);
    }
    if (note.bendSemitones) {
      c.strokeStyle = '#f1eadc';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(cx + wide, cy);
      c.quadraticCurveTo(cx + wide + 13, cy, cx + wide + 13, cy - gap * 0.9);
      c.stroke();
      c.font = `700 11px ${MONO}`;
      c.fillStyle = '#f1eadc';
      c.fillText(note.bendSemitones === 2 ? '1' : note.bendSemitones === 1 ? '½' : String(note.bendSemitones / 2), cx + wide + 13, cy - gap * 0.9 - 8);
    }
    c.globalAlpha = 1;
  }

  // Under the strings: finger, then pick direction. Palm-muted runs get one bracket.
  let muted: { from: number; to: number } | null = null;
  const brackets: { from: number; to: number }[] = [];
  for (const group of scene.timeline.groups) {
    const note = group[0];
    const isMuted = group.every((item) => has(item, 'palmMute'));
    if (isMuted) {
      if (muted) muted.to = note.startTime;
      else brackets.push((muted = { from: note.startTime, to: note.startTime }));
    } else muted = null;
    if (note.startTime < from || note.startTime > to) continue;
    const cx = x(note.startTime);
    const on = time >= note.startTime - 0.002 && time < note.startTime + note.duration - 0.002;
    const pressed = group.filter((item) => item.finger);
    pressed.slice(0, 1).forEach((item) => {
      if (pressed.length > 1) return;
      c.fillStyle = FINGER_COLORS[item.finger!];
      c.font = `700 11px ${MONO}`;
      c.fillText(String(item.finger), cx + (group.length === 1 ? size + 5 : wideOffset(item)), y(item.string) + 8);
    });
    if (note.pickDirection) {
      c.strokeStyle = on ? accent : '#c9c2bb';
      c.lineWidth = 2.2;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const down = note.pickDirection === 'down';
      const a = bottom + (down ? 21 : 33);
      const b = bottom + (down ? 33 : 21);
      const barb = down ? -4.5 : 4.5;
      c.beginPath();
      c.moveTo(cx, a);
      c.lineTo(cx, b);
      c.moveTo(cx - 4, b + barb);
      c.lineTo(cx, b);
      c.lineTo(cx + 4, b + barb);
      c.stroke();
    }
  }
  c.textAlign = 'left';
  for (const run of brackets) {
    if (run.to < from || run.from > to) continue;
    const a = x(run.from) - 8;
    const b = Math.max(a + 30, x(run.to) + 8);
    c.fillStyle = '#c9c2bb';
    c.font = `700 11px ${MONO}`;
    const above = y(1) - 13;
    const label = Math.min(Math.max(a, LABELS + 4), b - 26);
    c.fillText('P.M.', label + 12, above);
    if (b - label > 60) {
      c.strokeStyle = '#8d8681';
      c.lineWidth = 1.2;
      c.setLineDash([4, 4]);
      c.beginPath();
      c.moveTo(label + 44, above);
      c.lineTo(b, above);
      c.lineTo(b, above + 5);
      c.stroke();
      c.setLineDash([]);
    }
  }
  c.textAlign = 'center';

  // String names, always in sight.
  c.fillStyle = '#17151a';
  c.fillRect(0, 0, LABELS - 4, height);
  c.font = `600 13px ${MONO}`;
  STRING_LABELS.forEach((name, i) => {
    c.fillStyle = '#b3aba5';
    c.fillText(name, 13, y(i + 1) + 0.5);
  });

  if (count) {
    c.fillStyle = '#0d0c0ecc';
    c.beginPath();
    c.arc(playhead, y(3.5), 42, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = accent;
    c.font = '800 48px "Archivo Variable", sans-serif';
    c.fillText(String(score.timeSignature[0] + 1 - count), playhead, y(3.5) + 3);
  }
}

const wideOffset = (note: Note) => (note.fret > 9 ? 17 : 14);
