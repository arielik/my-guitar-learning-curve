import type { ReactNode } from 'react';
import type { Guitar, PartId } from '../content/guitars';

const NUT = 150;
const CX = 180;
const HEIGHT = 860;
/** Drawing units per inch of scale, so a Gibson is truly shorter than a Fender here. */
const INCH = 21.2;

interface Props {
  guitar: Guitar;
  mirrored: boolean;
  label: string;
  selected?: PartId | null;
  onPart?: (part: PartId) => void;
  className?: string;
}

const HEADS: Record<Guitar['head'], { path: string; pegs: [number, number, -1 | 1][] }> = {
  blade: { path: 'M162 152 156 118C140 92 128 62 122 28 124 16 138 14 148 22L204 74C212 84 206 96 202 108L198 152Z', pegs: [0, 1, 2, 3, 4, 5].map((i) => [150 - i * 5, 118 - i * 17, -1]) },
  strat: { path: 'M162 152 158 132C146 122 144 112 144 98L142 36C140 16 160 6 180 8 206 12 214 34 202 50 192 62 200 74 204 92 208 112 200 130 198 152Z', pegs: [0, 1, 2, 3, 4, 5].map((i) => [155 - i * 0.6, 120 - i * 17, -1]) },
  tele: { path: 'M162 152 160 134C148 126 146 114 146 100L144 34C144 18 160 12 178 18 196 24 204 34 196 46 190 56 194 70 198 88 201 108 198 130 198 152Z', pegs: [0, 1, 2, 3, 4, 5].map((i) => [157 - i * 0.6, 120 - i * 17, -1]) },
  'open-book': { path: 'M162 152 160 134 138 52C136 38 142 30 152 32 164 34 170 26 180 32 190 26 196 34 208 32 218 30 224 38 222 52L200 134 198 152Z', pegs: [0, 1, 2].flatMap((i): [number, number, -1 | 1][] => [[161 - i * 5, 116 - i * 27, -1], [199 + i * 5, 116 - i * 27, 1]]) },
  arrow: { path: 'M162 152 160 136 140 78C138 70 142 64 146 58L172 20C176 14 184 14 188 20L214 58C218 64 222 70 220 78L200 136 198 152Z', pegs: [0, 1, 2].flatMap((i): [number, number, -1 | 1][] => [[162 - i * 5, 118 - i * 22, -1], [198 + i * 5, 118 - i * 22, 1]]) },
};

const half = (y: number) => 18 + ((y - NUT) / 400) * 6;

export function GuitarDrawing({ guitar, mirrored, label, selected, onPart, className }: Props) {
  const { paint, id } = guitar;
  const scale = guitar.scaleInches * INCH;
  const fret = (n: number) => NUT + scale * (1 - 2 ** (-n / 12));
  const bridgeY = NUT + scale;
  const end = fret(guitar.frets) + 5;
  const stringX = (i: number, y: number) => CX + (i - 2.5) * (5.6 + ((y - NUT) / scale) * 2.6);
  const head = HEADS[guitar.head];
  const dots = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24].filter((n) => n <= guitar.frets);

  const part = (name: PartId, children: ReactNode) => (
    <g key={name} className={onPart ? 'cursor-pointer' : undefined} onClick={onPart && (() => onPart(name))}
      style={{ filter: selected === name ? 'drop-shadow(0 0 3px var(--accent)) drop-shadow(0 0 7px var(--accent)) brightness(1.25)' : undefined, opacity: selected && selected !== name ? 0.72 : 1 }}>
      {children}
    </g>
  );

  return (
    <svg viewBox={`20 0 320 ${HEIGHT}`} className={className} {...(onPart ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })} style={mirrored ? { transform: 'scaleX(-1)' } : undefined}>
      <defs>
        <radialGradient id={`paint-${id}`} cx="0.5" cy="0.55" r="0.62">
          <stop offset="0.25" stopColor={paint.body[0]} />
          <stop offset="1" stopColor={paint.body[1]} />
        </radialGradient>
        <linearGradient id={`metal-${id}`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.5" stopColor={paint.metal} />
          <stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </linearGradient>
      </defs>

      {part('body', (
        <>
          <path d={guitar.body} fill={`url(#paint-${id})`} stroke={paint.edge} strokeWidth="3" strokeLinejoin="round" />
          {guitar.guard && <path d={guitar.guard} fill={paint.guard} stroke="#0006" strokeWidth="1.500" strokeLinejoin="round" />}
        </>
      ))}
      {part('headstock', <path d={head.path} fill={paint.head} stroke="#0008" strokeWidth="2" strokeLinejoin="round" />)}
      {part('tuners', head.pegs.map(([x, y, side]) => (
        <g key={`${x}-${y}`}>
          <rect x={side < 0 ? x - 27 : x + 7} y={y - 2.5} width="20" height="5" fill={paint.metal} />
          <rect x={side < 0 ? x - 36 : x + 23} y={y - 7} width="13" height="14" rx="5" fill={paint.metal} stroke="#0008" />
          <circle cx={x + (side < 0 ? 9 : -9)} cy={y} r="4.500" fill={paint.metal} stroke="#0009" />
        </g>
      )))}
      {part('neck', (
        <path d={`M${CX - half(NUT)} ${NUT}L${CX - half(end)} ${end}H${CX + half(end)}L${CX + half(NUT)} ${NUT}Z`} fill={paint.board} stroke="#0008" strokeWidth="1.500" />
      ))}
      {part('frets', (
        <>
          {/* A wide, invisible target, because the wires are thin. */}
          <rect x={CX - 24} y={fret(1) - 10} width="48" height={end - fret(1)} fill="transparent" />
          {dots.map((n) => {
            const y = (fret(n - 1) + fret(n)) / 2;
            const w = half(y);
            if (guitar.inlay === 'shark') return <path key={n} d={`M${CX - w + 2} ${y + 5}L${CX + w - 10} ${y - (fret(n) - fret(n - 1)) / 2 + 3}V${y + 5}Z`} fill="#c8322b" />;
            if (guitar.inlay === 'block') return <rect key={n} x={CX - w * 0.62} y={y - (fret(n) - fret(n - 1)) * 0.28} width={w * 1.24} height={(fret(n) - fret(n - 1)) * 0.56} rx="2" fill="#e6e0cf" opacity="0.85" />;
            return (n % 12 === 0 ? [-8, 8] : [0]).map((dx) => <circle key={`${n}${dx}`} cx={CX + dx} cy={y} r="3.400" fill={paint.board === '#d9b27c' ? '#2a1d14' : '#efe9dc'} />);
          })}
          {Array.from({ length: guitar.frets }, (_, i) => i + 1).map((n) => (
            <line key={n} x1={CX - half(fret(n))} x2={CX + half(fret(n))} y1={fret(n)} y2={fret(n)} stroke={selected === 'frets' ? 'var(--accent)' : '#d6d5da'} strokeWidth="1.900" />
          ))}
        </>
      ))}
      {part('nut', <rect x={CX - 19.5} y={NUT - 5} width="39" height="7" rx="1.500" fill="#f0e8d6" stroke="#0006" />)}

      {part('pickups', guitar.pickups.map((pickup) => {
        const tall = pickup.kind === 'humbucker' ? 32 : 15;
        const tilt = pickup.kind === 'single' && pickup.at === 'bridge' ? -9 : 0;
        const light = guitar.guard && paint.guard === '#ece7da';
        return (
          <g key={pickup.y} transform={`rotate(${tilt} ${CX} ${pickup.y})`}>
            <rect x={CX - 34} y={pickup.y - tall / 2} width="68" height={tall} rx={pickup.kind === 'single' ? 7 : 4} fill={light ? '#f7f3ea' : guitar.brand === 'Gibson' ? '#c9c9cf' : '#0c0b0d'} stroke={light ? '#0005' : '#6a6870'} strokeWidth="1.500" />
            {(pickup.kind === 'humbucker' ? [-8, 8] : [0]).map((dy) => [0, 1, 2, 3, 4, 5].map((i) => (
              <circle key={`${dy}${i}`} cx={stringX(i, pickup.y)} cy={pickup.y + dy} r="2.300" fill={light || guitar.brand === 'Gibson' ? '#77757c' : '#a9a8ad'} />
            )))}
          </g>
        );
      }))}
      {part('bridge', (
        <>
          {guitar.bridge === 'plate' && <rect x={CX - 38} y={bridgeY - 44} width="76" height="62" rx="4" fill="none" stroke={paint.metal} strokeWidth="5" />}
          <rect x={CX - 38} y={bridgeY - 9} width="76" height={guitar.bridge === 'stop' ? 13 : 30} rx="4" fill={paint.metal} stroke="#0009" strokeWidth="1.500" />
          {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={stringX(i, bridgeY) - 3.4} y={bridgeY - 6} width="6.800" height={guitar.bridge === 'stop' ? 7 : 17} rx="1.500" fill={`url(#metal-${id})`} stroke="#0007" strokeWidth="0.800" />)}
          {guitar.bridge === 'stop' && <rect x={CX - 38} y={bridgeY + 22} width="76" height="11" rx="5" fill={paint.metal} stroke="#0009" strokeWidth="1.500" />}
          {guitar.bridge === 'tremolo' && <path d={`M${CX + 30} ${bridgeY + 14}C${CX + 60} ${bridgeY + 24} ${CX + 44} ${bridgeY - 60} ${CX + 74} ${bridgeY - 104}`} fill="none" stroke={paint.metal} strokeWidth="4.500" strokeLinecap="round" />}
        </>
      ))}
      {part('strings', (
        <>
          <rect x={CX - 14} y={end + 3} width="28" height="12" fill="transparent" />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const pegs = head.pegs;
            const peg = guitar.head === 'open-book' || guitar.head === 'arrow'
              ? pegs.filter(([, , side]) => (i < 3 ? side < 0 : side > 0)).toSorted((a, b) => b[1] - a[1])[i < 3 ? i : 5 - i]
              : pegs[i];
            const pegX = peg[0] + (peg[2] < 0 ? 9 : -9);
            const last = guitar.bridge === 'stop' ? bridgeY + 24 : bridgeY + 6;
            return (
              <path key={i} d={`M${pegX} ${peg[1]}L${stringX(i, NUT)} ${NUT - 2}L${stringX(i, last)} ${last}`} fill="none"
                stroke={selected === 'strings' ? 'var(--accent)' : i < 3 ? '#cdbb97' : '#e4e4ea'} strokeWidth={2.3 - i * 0.28} pointerEvents="stroke" />
            );
          })}
        </>
      ))}
      {part('selector', guitar.selector.style === 'blade' ? (
        <g transform={`rotate(${guitar.id === 'telecaster' ? 0 : -28} ${guitar.selector.x} ${guitar.selector.y})`}>
          <rect x={guitar.selector.x - 12} y={guitar.selector.y - 19} width="24" height="38" fill="transparent" />
          <rect x={guitar.selector.x - 2.5} y={guitar.selector.y - 15} width="5" height="30" rx="2" fill="#050505" stroke="#77757c" />
          <rect x={guitar.selector.x - 5} y={guitar.selector.y - 8} width="10" height="9" rx="3" fill={guitar.guard && paint.guard === '#ece7da' ? '#fff' : '#8d8b93'} stroke="#0008" />
        </g>
      ) : (
        <>
          <circle cx={guitar.selector.x} cy={guitar.selector.y} r="13" fill="#e8dcb8" stroke="#0008" />
          <circle cx={guitar.selector.x} cy={guitar.selector.y} r="5.500" fill="#f8f1dc" stroke="#0009" strokeWidth="1.500" />
        </>
      ))}
      {(['volume', 'tone'] as const).map((kind) => part(kind, guitar.controls.filter((control) => control.kind === kind).map((control) => (
        <g key={control.y}>
          <circle cx={control.x} cy={control.y} r="13" fill={guitar.brand === 'Gibson' ? '#d8a94a' : guitar.guard && paint.guard === '#ece7da' ? '#f7f3ea' : paint.metal} stroke="#0009" strokeWidth="2" />
          <line x1={control.x} x2={control.x + (kind === 'volume' ? 6 : 8)} y1={control.y} y2={control.y - (kind === 'volume' ? 9 : 5)} stroke="#000a" strokeWidth="2.500" strokeLinecap="round" />
        </g>
      ))))}
      {part('jack', (
        <>
          <circle cx={guitar.jack.x} cy={guitar.jack.y} r="10" fill={paint.metal} stroke="#0009" strokeWidth="2" />
          <circle cx={guitar.jack.x} cy={guitar.jack.y} r="4.500" fill="#050505" />
        </>
      ))}
    </svg>
  );
}
