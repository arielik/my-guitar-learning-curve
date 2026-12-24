import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { useI18n } from '../i18n';
import { audioLatency, audioNow, click, pluck, wake, type Voice } from '../lib/audio/engine';
import { useFrame } from '../lib/hooks';
import { Choices, Says, Slider, Toy } from './parts';

export type PatternId = 'whole' | 'half' | 'quarter' | 'eighth' | 'rock' | 'gallop';
/** Cells of a bar in sixteenths. */
const PATTERNS: Record<PatternId, number[]> = {
  whole: [0],
  half: [0, 8],
  quarter: [0, 4, 8, 12],
  eighth: [0, 2, 4, 6, 8, 10, 12, 14],
  rock: [0, 2, 4, 6, 10, 12],
  gallop: [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15],
};

interface Props {
  patterns: PatternId[];
  /** 8 shows "1 & 2 &", 16 also shows the steps in between. */
  cells?: 8 | 16;
  muted?: boolean;
}

/** One bar that repeats. Switch notes on and off while it plays. */
export function BeatGrid({ patterns, cells = 8, muted = false }: Props) {
  const { t } = useI18n();
  const size = 16 / cells;
  const [on, setOn] = useState<ReadonlySet<number>>(() => new Set(PATTERNS[patterns[0]]));
  const [bpm, setBpm] = useState(cells === 16 ? 60 : 76);
  const [playing, setPlaying] = useState(false);
  const live = useRef({ on, bpm });
  const queue = useRef<{ step: number; when: number }[]>([]);
  const stop = useRef<(() => void) | null>(null);
  const lights = useRef<(HTMLElement | null)[]>([]);
  useEffect(() => {
    live.current = { on, bpm };
  }, [on, bpm]);
  useEffect(() => () => stop.current?.(), []);

  const start = async () => {
    const ctx = await wake();
    let step = 0;
    let when = ctx.currentTime + 0.1;
    let voices: Voice[] = [];
    const pump = () => {
      const horizon = audioNow() + (document.hidden ? 1.8 : 0.15);
      while (when < horizon) {
        const { on, bpm } = live.current;
        const beat = 60 / bpm;
        if (step % 4 === 0) voices.push(click(when, step === 0));
        if (on.has(step)) {
          const next = Array.from({ length: 16 }, (_, i) => i + 1).find((i) => on.has((step + i) % 16)) ?? 16;
          voices.push(pluck(40, { when, duration: Math.min(next, 16) * (beat / 4) * 0.96, damping: muted ? 'palm' : 'open' }));
        }
        queue.current.push({ step, when });
        voices = voices.slice(-40);
        step = (step + 1) % 16;
        when += beat / 4;
      }
    };
    const timer = window.setInterval(pump, 25);
    stop.current = () => {
      window.clearInterval(timer);
      for (const voice of voices) voice.stop();
      queue.current = [];
      stop.current = null;
    };
    pump();
    setPlaying(true);
  };

  useFrame(() => {
    const now = audioNow() - audioLatency();
    while (queue.current.length > 1 && queue.current[1].when <= now) queue.current.shift();
    const head = queue.current[0];
    const lit = playing && head && head.when <= now ? Math.floor(head.step / size) : -1;
    lights.current.forEach((node, i) => node?.toggleAttribute('data-lit', i === lit));
  });

  const count = (cell: number) => {
    const step = cell * size;
    return step % 4 === 0 ? String(step / 4 + 1) : step % 4 === 2 ? t('beat.and') : '·';
  };
  const chosen = patterns.find((id) => PATTERNS[id].length === on.size && PATTERNS[id].every((step) => on.has(step))) ?? null;

  return (
    <Toy label={t('beat.label')}>
      <Choices label={t('beat.pick')} options={patterns} value={chosen} onChange={(id) => setOn(new Set(PATTERNS[id]))} name={(id) => t(`beat.${id}.name`)} />
      <div className={`mt-5 grid gap-1.5 ${cells === 16 ? 'grid-cols-8 sm:grid-cols-[repeat(16,minmax(0,1fr))]' : 'grid-cols-8'}`}>
        {Array.from({ length: cells }, (_, cell) => {
          const step = cell * size;
          const active = on.has(step);
          return (
            <button key={cell} type="button" ref={(node) => { lights.current[cell] = node; }} aria-pressed={active} aria-label={t('beat.cell', { count: `${Math.floor(step / 4) + 1}${step % 4 ? ` ${count(cell)}` : ''}` })}
              onClick={() => {
                const next = new Set(on);
                if (active) next.delete(step);
                else next.add(step);
                setOn(next);
              }}
              className="border-line data-lit:border-bone aria-pressed:bg-accent aria-pressed:text-accent-ink bg-stage text-ash flex h-20 flex-col items-center justify-center gap-1 rounded-lg border-2 font-mono">
              <span className={`${step % 4 === 0 ? 'text-xl font-bold' : 'text-base'}`}>{count(cell)}</span>
              {active && <span aria-hidden="true" className="text-lg leading-none font-bold">{cells === 16 ? (step % 4 === 3 ? '↑' : '↓') : step % 4 ? '↑' : '↓'}</span>}
            </button>
          );
        })}
      </div>
      <Slider label={t('beat.speed', { bpm })} min={40} max={140} step={2} value={bpm} onChange={setBpm} text={`${bpm} bpm`} />
      <button type="button" className="btn-main mt-3" onClick={() => {
        if (playing) {
          stop.current?.();
          setPlaying(false);
        } else void start();
      }}>
        <Icon name={playing ? 'stop' : 'play'} /> {t(playing ? 'beat.stop' : 'beat.play')}
      </button>
      <Says title={chosen ? t(`beat.${chosen}.name`) : t('beat.own')}><p>{chosen ? t(`beat.${chosen}.text`) : t('beat.ownText')}</p></Says>
    </Toy>
  );
}
