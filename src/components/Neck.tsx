import { useMemo, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { useI18n } from '../i18n';
import { useWidth } from '../lib/hooks';
import { FINGER_COLORS, neckGeometry, type NeckGeometry, type NeckView } from '../lib/neck';
import { STRINGS, STRING_LABELS } from '../lib/score';
import { useSettings } from '../lib/settings';

export interface Marker {
  string: number;
  fret: number;
  kind?: 'now' | 'next' | 'soft' | 'root' | 'good' | 'bad' | 'mute';
  finger?: number;
  label?: string;
}

interface Props {
  view: NeckView;
  markers?: Marker[];
  /** Strings that are sounding. They glow from the finger to the bridge. */
  ringing?: { string: number; fret: number; key: string | number }[];
  onTap?: (string: number, fret: number) => void;
  label: string;
  /** Drawn on top, in the same coordinates. */
  children?: (geometry: NeckGeometry) => ReactNode;
  top?: number;
}

const DOTS = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];
const GAUGE = [0, 1.1, 1.4, 1.9, 2.6, 3.3, 4];
const BOARD = '#1c1412';

export function Neck({ view, markers = [], ringing = [], onTap, label, children, top }: Props) {
  const { t } = useI18n();
  const { leftHanded } = useSettings();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [cursor, setCursor] = useState<{ string: number; fret: number } | null>(null);
  const small = width < 520;
  const { from, to } = view;
  const g = useMemo(() => neckGeometry({ from, to }, width, { gap: small ? 23 : 28, top, mirrored: leftHanded }), [from, to, width, small, top, leftHanded]);

  const edgeA = g.wireX(Math.max(0, from - 1));
  const edgeB = g.wireX(to);
  const boardX = Math.min(edgeA, edgeB);
  const boardWidth = Math.abs(edgeB - edgeA);
  const bridgeSide = leftHanded ? 0 : width;
  const nutSide = leftHanded ? width : 0;
  const frets = Array.from({ length: to - Math.max(1, from) + 1 }, (_, i) => Math.max(1, from) + i);
  const y1 = g.stringY(1) - g.gap / 2;
  const y6 = g.stringY(6) + g.gap / 2;

  const tapped = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const spot = g.hit(event.clientX - box.left, event.clientY - box.top);
    if (spot) onTap?.(spot.string, spot.fret);
  };
  const onKey = (event: KeyboardEvent) => {
    const now = cursor ?? { string: 6, fret: from };
    const step = leftHanded ? -1 : 1;
    const moves: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowRight: [0, step], ArrowLeft: [0, -step] };
    const move = moves[event.key];
    if (move) {
      setCursor(cursor ? { string: Math.min(6, Math.max(1, now.string + move[0])), fret: Math.min(to, Math.max(from, now.fret + move[1])) } : now);
    } else if ((event.key === 'Enter' || event.key === ' ') && cursor) onTap?.(cursor.string, cursor.fret);
    else return;
    event.preventDefault();
  };

  return (
    <div ref={ref} className="w-full select-none" {...(onTap && { tabIndex: 0, role: 'application', 'aria-label': `${label} ${t('neck.keys')}`, onKeyDown: onKey, onBlur: () => setCursor(null) })}>
      <svg width={width} height={g.height} viewBox={`0 0 ${width} ${g.height}`} className={`block ${onTap ? 'cursor-pointer touch-manipulation' : ''}`}
        {...(onTap ? { 'aria-hidden': true, onPointerUp: tapped } : { role: 'img', 'aria-label': label })}>
        <defs>
          <linearGradient id="board" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#120c0b" />
            <stop offset="0.5" stopColor="#2a1d19" />
            <stop offset="1" stopColor="#120c0b" />
          </linearGradient>
          <linearGradient id="wire" x1="0" x2="1">
            <stop offset="0" stopColor="#6f6e74" />
            <stop offset="0.45" stopColor="#efeef2" />
            <stop offset="1" stopColor="#7d7c82" />
          </linearGradient>
        </defs>
        <rect x={boardX} y={y1} width={boardWidth} height={y6 - y1} fill="url(#board)" />
        {frets.filter((fret) => DOTS.includes(fret)).flatMap((fret) =>
          (fret % 12 === 0 ? [2, 4] : [3]).map((after) => (
            <circle key={`${fret}-${after}`} cx={g.spotX(fret)} cy={(g.stringY(after) + g.stringY(after + 1)) / 2} r={small ? 5 : 6.5} fill="#d9d2c3" opacity="0.5" />
          )),
        )}
        {frets.map((fret) => <rect key={fret} x={g.wireX(fret) - 1.75} y={y1} width="3.5" height={y6 - y1} rx="1" fill="url(#wire)" />)}
        {from <= 1 && <rect x={g.wireX(0) - 3.5} y={y1 - 1} width="7" height={y6 - y1 + 2} rx="1.500" fill="#e9e0cc" />}

        {STRINGS.map((string) => {
          const ring = ringing.find((item) => item.string === string);
          const y = g.stringY(string);
          const start = ring ? (ring.fret === 0 ? g.wireX(0) : ring.fret >= Math.max(1, from) && ring.fret <= to ? g.spotX(ring.fret) : g.wireX(to)) : nutSide;
          return (
            <g key={string}>
              <line x1={nutSide} x2={bridgeSide} y1={y + GAUGE[string] / 2 + 1} y2={y + GAUGE[string] / 2 + 1} stroke="#000" strokeOpacity="0.55" strokeWidth="1.500" />
              <line x1={nutSide} x2={bridgeSide} y1={y} y2={y} stroke={string > 3 ? '#b5a58a' : '#c4c4ca'} strokeWidth={GAUGE[string]} />
              {ring && (
                <g key={ring.key} className="ringing">
                  <line x1={start} x2={bridgeSide} y1={y} y2={y} stroke="var(--accent)" strokeWidth={GAUGE[string] + 9} strokeOpacity="0.2" />
                  <line x1={start} x2={bridgeSide} y1={y} y2={y} stroke="var(--accent)" strokeWidth={GAUGE[string] + 1.5} />
                </g>
              )}
            </g>
          );
        })}

        {frets.map((fret) => (
          <text key={fret} x={g.spotX(fret)} y={g.height - 6} textAnchor="middle" className="font-mono" fontSize="12.500" fontWeight={DOTS.includes(fret) ? 700 : 400} fill={DOTS.includes(fret) ? '#f1eadc' : '#a39c97'}>
            {fret}
          </text>
        ))}
        {from === 0 && STRINGS.filter((string) => !markers.some((m) => m.string === string && m.fret === 0)).map((string) => (
          <text key={string} x={g.spotX(0)} y={g.stringY(string) + 4.5} textAnchor="middle" className="font-mono" fontSize="13" fontWeight="600" fill="#b3aba5" stroke={'#17151a'} strokeWidth="5" paintOrder="stroke">
            {STRING_LABELS[string - 1]}
          </text>
        ))}

        {children?.(g)}
        {markers.map((marker) => <Spot key={`${marker.string}-${marker.fret}-${marker.kind}`} marker={marker} g={g} small={small} />)}
        {cursor && <rect x={g.spotX(cursor.fret) - 17} y={g.stringY(cursor.string) - g.gap / 2} width="34" height={g.gap} rx="8" fill="none" stroke="#fff" strokeWidth="3" />}
      </svg>
      {onTap && <p className="sr-only" aria-live="polite">{cursor && t('neck.spot', cursor)}</p>}
    </div>
  );
}

function Spot({ marker, g, small }: { marker: Marker; g: NeckGeometry; small: boolean }) {
  const { kind = 'now', finger, label } = marker;
  const x = g.spotX(marker.fret);
  const y = g.stringY(marker.string);
  const r = small ? 10 : 12;
  const text = label ?? (finger ? String(finger) : marker.fret === 0 ? '0' : '');
  const color = kind === 'good' ? '#7bd88f' : kind === 'bad' ? '#ff7b6b' : kind === 'root' ? 'var(--accent)' : finger ? FINGER_COLORS[finger] : kind === 'soft' ? '#8d8681' : 'var(--accent)';
  if (kind === 'mute') {
    return <path d={`M${x - 5} ${y - 5}l10 10m0-10-10 10`} stroke="#ff7b6b" strokeWidth="3" strokeLinecap="round" />;
  }
  if (kind === 'next') {
    return <circle cx={x} cy={y} r={r - 1} fill={BOARD} fillOpacity="0.75" stroke={color} strokeWidth="2" strokeDasharray="4 3" />;
  }
  const wide = text.length > 2 ? text.length * 3.6 : 0;
  return (
    <g>
      {kind !== 'soft' && <rect x={x - r - 4 - wide} y={y - r - 4} width={(r + 4 + wide) * 2} height={(r + 4) * 2} rx={r + 4} fill={color} opacity="0.25" />}
      <rect x={x - r - wide} y={y - r} width={(r + wide) * 2} height={r * 2} rx={r} fill={kind === 'soft' && !finger ? '#3a3430' : color} stroke="#0d0c0e" strokeWidth="1.500" />
      <text x={x} y={y + 4.5} textAnchor="middle" className="font-mono" fontSize={small ? 12 : 13.5} fontWeight="700" fill={kind === 'soft' && !finger ? '#f1eadc' : '#17110a'}>
        {text}
      </text>
    </g>
  );
}
