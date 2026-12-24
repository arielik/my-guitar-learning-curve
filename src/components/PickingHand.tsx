import { useRef } from 'react';
import { useI18n } from '../i18n';
import { useFrame, useReducedMotion } from '../lib/hooks';
import { has } from '../lib/score';
import { useSettings } from '../lib/settings';
import type { Timeline } from '../lib/timeline';

interface Props {
  timeline: Timeline;
  position: () => number;
  /** False while stopped: the pick waits next to the first string it will play. */
  moving: () => boolean;
}

const WIDTH = 230;
const TOP = 46;
const GAP = 20;
const PICK_X = 96;
const yOf = (string: number) => TOP + (6 - string) * GAP;
const GAUGE = [0, 1.2, 1.5, 2, 2.8, 3.5, 4.2];
const LETTERS = ['', 'E', 'B', 'G', 'D', 'A', 'E'];

/**
 * The picking hand as in a mirror: the thick string is on top and the floor is down,
 * so a downstroke really moves down on the screen.
 */
export function PickingHand({ timeline, position, moving }: Props) {
  const { t } = useI18n();
  const { leftHanded } = useSettings();
  const reduced = useReducedMotion();
  const hand = useRef<SVGGElement>(null);
  const palm = useRef<SVGGElement>(null);
  const arrow = useRef<SVGPathElement>(null);
  const strings = useRef<(SVGLineElement | null)[]>([]);
  const word = useRef<HTMLParagraphElement>(null);
  const shown = useRef({ y: yOf(6) - GAP / 2, lift: 0, word: '' });

  useFrame(() => {
    const time = position();
    const { groups } = timeline;
    const index = timeline.indexAt(time);
    const isPicked = (i: number) => groups[i]?.[0].pickDirection !== undefined || !groups[i]?.some((note) => has(note, 'hammerOn') || has(note, 'pullOff') || has(note, 'slide'));
    let now = index;
    while (now >= 0 && !isPicked(now)) now--;
    let next = index + 1;
    while (next < groups.length && !isPicked(next)) next++;

    /** Where the pick is before and after it crosses the strings of a group. */
    const path = (i: number) => {
      const group = groups[i];
      const numbers = group.map((note) => note.string);
      const above = yOf(Math.max(...numbers)) - GAP / 2;
      const below = yOf(Math.min(...numbers)) + GAP / 2;
      return group[0].pickDirection === 'up' ? { from: below, to: above } : { from: above, to: below };
    };

    let y = shown.current.y;
    let lift = 0;
    const last = now >= 0 ? path(now) : null;
    const coming = next < groups.length ? path(next) : null;
    if (last) {
      const since = time - groups[now][0].startTime;
      const stroke = 0.05 + groups[now].length * 0.012;
      if (since < stroke && !reduced) y = last.from + (last.to - last.from) * (since / stroke);
      else if (coming) {
        // Travels back through the air, and is in place just before the next note.
        const room = Math.max(0.01, groups[next][0].startTime - groups[now][0].startTime - stroke - 0.03);
        const part = Math.min(1, Math.max(0, (since - stroke) / Math.min(room, 0.35)));
        const eased = part * part * (3 - 2 * part);
        y = last.to + (coming.from - last.to) * eased;
        if (Math.abs(coming.from - last.to) > 2) lift = Math.sin(part * Math.PI);
      } else y = last.to;
    } else if (coming) y = coming.from;
    shown.current.y = y;

    const group = groups[now >= 0 && moving() ? now : Math.min(next, groups.length - 1)] ?? [];
    const muted = group.length > 0 && group.every((note) => has(note, 'palmMute'));
    hand.current?.setAttribute('transform', `translate(${PICK_X + lift * 5} ${y}) scale(${1 + lift * 0.08})`);
    if (hand.current) hand.current.style.opacity = String(1 - lift * 0.35);
    if (palm.current) palm.current.style.opacity = muted ? '1' : '0';
    const up = group[0]?.pickDirection === 'up';
    arrow.current?.setAttribute('d', up ? 'M14 118V58M4 71 14 57 24 71' : 'M14 56v60M4 105l10 14 10-14');
    if (arrow.current) arrow.current.style.opacity = now >= 0 && moving() && time - groups[now][0].startTime < 0.22 ? '1' : '0.35';

    const sounding = moving() ? timeline.sounding(time) : [];
    strings.current.forEach((line, i) => line?.setAttribute('stroke', sounding.some((note) => note.string === i + 1) ? 'var(--accent)' : i > 2 ? '#b5a58a' : '#c4c4ca'));
    const label = !group.length ? '' : `${group[0].pickDirection ? t(up ? 'picking.up' : 'picking.down') : t('picking.none')}${muted ? ` · ${t('picking.palm')}` : ''}`;
    if (word.current && label !== shown.current.word) {
      shown.current.word = label;
      word.current.textContent = label;
    }
  });

  return (
    <figure className="flex min-w-0 flex-col">
      <svg viewBox={`0 0 ${WIDTH} 176`} role="img" aria-label={t('picking.label')} className="block w-full" style={leftHanded ? { transform: 'scaleX(-1)' } : undefined}>
        <rect x="118" y={TOP - 14} width="20" height={GAP * 5 + 28} rx="5" fill="#0d0c0e" stroke="#37323d" />
        {[1, 2, 3, 4, 5, 6].map((string) => <circle key={string} cx="128" cy={yOf(string)} r="2.500" fill="#8d8681" />)}
        <rect x="196" y={TOP - 18} width="22" height={GAP * 5 + 36} rx="4" fill="#3a363f" stroke="#5d5763" />
        {[1, 2, 3, 4, 5, 6].map((string, i) => (
          <line key={string} ref={(node) => { strings.current[i] = node; }} x1="46" x2="207" y1={yOf(string)} y2={yOf(string)} strokeWidth={GAUGE[string]} stroke="#b5a58a" />
        ))}
        <g ref={palm} className="transition-opacity duration-150">
          <path d={`M176 ${TOP - 24}c16-8 40-6 58 6v${GAP * 5 + 22}c-20 16-46 18-60 6-9-34-9-100 2-134Z`} fill="#6b5148" stroke="#0d0c0e" strokeWidth="2" />
          <path d={`M180 ${TOP - 14}c-7 34-7 86-1 118`} stroke="var(--accent)" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
        <path ref={arrow} fill="none" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <g ref={hand}>
          {/* Thumb over the pick, index finger curled behind it, forearm towards the body. */}
          <path d="M20-30C40-46 74-50 134-52v44C96 0 62 6 40 4 24 2 12-6 12-14c0-6 3-12 8-16Z" fill="#6b5148" stroke="#0d0c0e" strokeWidth="2" />
          <path d="M34 2c-12 6-28 4-34-6-4-7 2-13 10-12l22 4" fill="#7a5d52" stroke="#0d0c0e" strokeWidth="2" strokeLinejoin="round" />
          <path d="M0 5C-5-1-9-8-7-13-5-18 9-18 12-13 14-8 5-1 0 5Z" fill="var(--accent)" stroke="#0d0c0e" strokeWidth="1.500" />
          <path d="M44-24C30-26 14-20 6-14c-4 4 0 9 6 8 10-2 22-4 32-4Z" fill="#8a6b5f" stroke="#0d0c0e" strokeWidth="2" strokeLinejoin="round" />
        </g>
        {[1, 2, 3, 4, 5, 6].map((string) => (
          <text key={string} x={leftHanded ? -34 : 34} y={yOf(string) + 4.500} transform={leftHanded ? 'scale(-1 1)' : undefined} fontSize="13" fontWeight="600" className="font-mono" fill="#b3aba5">{LETTERS[string]}</text>
        ))}
      </svg>
      <figcaption className="text-center text-sm leading-snug">
        <p ref={word} className="min-h-5 font-semibold" />
        <p className="text-smoke text-xs">{t('picking.mirror')}</p>
      </figcaption>
    </figure>
  );
}
