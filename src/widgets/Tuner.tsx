import { useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { useI18n } from '../i18n';
import { audition } from '../lib/audio/engine';
import { useMic, type Heard, type MicState } from '../lib/mic';
import { hzOf, letterOf, midiFromHz, STANDARD_TUNING } from '../lib/score';
import { Toy } from './parts';

const ORDER = [6, 5, 4, 3, 2, 1];

export function MicButton({ state, start, stop }: { state: MicState; start: () => void; stop: () => void }) {
  const { t } = useI18n();
  return (
    <div>
      <button type="button" className={state === 'on' ? 'btn-soft' : 'btn-main'} disabled={state === 'asking'} onClick={state === 'on' ? stop : start}>
        <Icon name={state === 'on' ? 'stop' : 'mic'} />
        {t(state === 'on' ? 'mic.stop' : state === 'asking' ? 'mic.asking' : 'mic.start')}
      </button>
      {(state === 'denied' || state === 'missing') && <p role="alert" className="text-bad mt-3">{t(state === 'denied' ? 'mic.denied' : 'mic.missing')}</p>}
    </div>
  );
}

/** Needle from -50 to +50 cents. Position, arrow and words all say the same thing. */
export function Needle({ cents }: { cents: number | null }) {
  const { t } = useI18n();
  const good = cents !== null && Math.abs(cents) <= 5;
  const color = cents === null ? '#5d5763' : good ? 'var(--color-good)' : 'var(--color-accent)';
  const shown = Math.max(-50, Math.min(50, cents ?? 0));
  return (
    <div>
      <svg viewBox="0 0 320 128" className="mx-auto block w-full max-w-md" aria-hidden="true">
        {Array.from({ length: 21 }, (_, i) => i - 10).map((i) => {
          const angle = (i * 6 * Math.PI) / 180;
          const long = i % 5 === 0;
          return <line key={i} x1={160 + Math.sin(angle) * 104} y1={130 - Math.cos(angle) * 104} x2={160 + Math.sin(angle) * (long ? 122 : 115)} y2={130 - Math.cos(angle) * (long ? 122 : 115)} stroke={i === 0 ? 'var(--color-good)' : '#8d8681'} strokeWidth={i === 0 ? 5 : long ? 3 : 1.5} strokeLinecap="round" />;
        })}
        <g style={{ transform: `rotate(${shown * 1.2}deg)`, transformOrigin: '160px 130px', transition: 'transform 90ms linear' }}>
          <line x1="160" y1="126" x2="160" y2="34" stroke={color} strokeWidth="5" strokeLinecap="round" />
        </g>
        <circle cx="160" cy="130" r="13" fill={color} />
      </svg>
      <p className="mt-2 min-h-7 text-center text-lg font-semibold" style={{ color: good ? 'var(--color-good)' : undefined }}>
        {cents === null ? '' : good ? `✓ ${t('tuner.good')}` : cents < 0 ? `↑ ${t('tuner.low')}` : `↓ ${t('tuner.high')}`}
      </p>
    </div>
  );
}

export function Tuner() {
  const { t, note } = useI18n();
  const [target, setTarget] = useState<number | null>(null);
  const [heard, setHeard] = useState<{ string: number; cents: number; hz: number } | null>(null);
  const recent = useRef<number[]>([]);
  const silence = useRef(0);
  const mic = useMic(({ pitch }: Heard) => {
    if (!pitch) {
      // Hold the last reading for a moment, while the string dies away.
      if (++silence.current > 20) setHeard(null);
      return;
    }
    silence.current = 0;
    const midi = midiFromHz(pitch.hz);
    if (recent.current.length && Math.abs(recent.current[recent.current.length - 1] - midi) > 0.6) recent.current = [];
    recent.current = [...recent.current, midi].slice(-5);
    const steady = recent.current.toSorted((a, b) => a - b)[recent.current.length >> 1];
    const string = target ?? ORDER.toSorted((a, b) => Math.abs(STANDARD_TUNING[a - 1] - steady) - Math.abs(STANDARD_TUNING[b - 1] - steady))[0];
    setHeard({ string, cents: (steady - STANDARD_TUNING[string - 1]) * 100, hz: pitch.hz });
  });
  const active = target ?? heard?.string ?? null;

  return (
    <Toy label={t('tuner.label')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MicButton {...mic} />
        {target !== null && <button type="button" className="link" onClick={() => setTarget(null)}>{t('tuner.auto')}</button>}
      </div>
      <div className="mt-6 text-center">
        <p className="plate min-h-14 text-5xl">{active ? note(STANDARD_TUNING[active - 1]) : '–'}</p>
        <p className="text-ash min-h-6 font-mono text-sm">{active && `${t('tuner.string', { n: active })} · ${heard ? `${heard.hz.toFixed(1)} Hz → ` : ''}${hzOf(STANDARD_TUNING[active - 1]).toFixed(1)} Hz`}</p>
      </div>
      <div className="mt-2" aria-live="polite"><Needle cents={heard ? heard.cents : null} /></div>
      <p className="text-ash mt-4 mb-2 text-sm">{t('tuner.tones')}</p>
      <div className="grid grid-cols-6 gap-2">
        {ORDER.map((string) => (
          <button key={string} type="button" aria-pressed={target === string} className="btn-soft h-16 flex-col gap-0 px-1"
            aria-label={`${t('tuner.string', { n: string })}: ${note(STANDARD_TUNING[string - 1])}`}
            onClick={() => {
              setTarget(string);
              setHeard(null);
              recent.current = [];
              void audition(STANDARD_TUNING[string - 1], { duration: 3.4, tone: 'clean' });
            }}>
            <span className="font-mono text-xl font-bold">{letterOf(STANDARD_TUNING[string - 1])}</span>
            <span className="text-smoke text-xs">{string}</span>
          </button>
        ))}
      </div>
    </Toy>
  );
}

/** Turn an imaginary peg and hear the note climb. Practice for the real one, with no string to snap. */
export function PegTrainer() {
  const { t, note } = useI18n();
  const [cents, setCents] = useState(-42);
  const midi = 45;
  const play = (value: number) => void audition(midi + value / 100, { duration: 1.4, tone: 'clean' });
  const turn = (step: number) => {
    const next = Math.max(-50, Math.min(50, cents + step));
    setCents(next);
    play(next);
  };
  return (
    <Toy label={t('peg.label')}>
      <p className="text-center text-lg font-bold">{t('tuner.string', { n: 5 })} · {note(midi)}</p>
      <Needle cents={cents} />
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" className="btn-soft" onClick={() => turn(-6)}>↓ {t('peg.loosen')}</button>
        <button type="button" className="btn-soft" onClick={() => turn(6)}>↑ {t('peg.tighten')}</button>
        <button type="button" className="btn-soft" onClick={() => play(cents)}><Icon name="sound" /> {t('peg.yours')}</button>
        <button type="button" className="btn-soft" onClick={() => play(0)}><Icon name="sound" /> {t('peg.goal')}</button>
      </div>
    </Toy>
  );
}

const BARS = 18;

/** Is the guitar getting through to this computer? */
export function SoundCheck() {
  const { t, note } = useI18n();
  const [loud, setLoud] = useState(0);
  const [name, setName] = useState<string | null>(null);
  const mic = useMic(({ level: now, pitch }) => {
    setLoud((before) => Math.max(now, before * 0.85));
    if (pitch) setName(note(Math.round(midiFromHz(pitch.hz))));
  });
  const on = mic.state === 'on';
  // -60 dB is empty, 0 dB is full.
  const lit = on ? Math.max(0, Math.min(BARS, Math.round((1 + Math.log10(Math.max(loud, 1e-6)) / 3) * BARS))) : 0;
  const verdict = !on ? null : loud > 0.5 ? 'loud' : loud > 0.012 ? 'good' : loud > 0.003 ? 'faint' : 'silent';
  return (
    <Toy label={t('check.label')}>
      <MicButton {...mic} />
      <div className="mt-5 flex h-16 items-end gap-1" aria-hidden="true">
        {Array.from({ length: BARS }, (_, i) => (
          <span key={i} className={`flex-1 rounded-sm ${i < lit ? (i > 15 ? 'bg-bad' : 'bg-accent') : 'bg-cab-2'}`} style={{ height: `${30 + (i / BARS) * 70}%` }} />
        ))}
      </div>
      <div className="mt-4 min-h-20" aria-live="polite">
        {verdict ? <p className="font-semibold">{t(`check.${verdict}`)}</p> : <p className="text-ash">{t('check.idle')}</p>}
        {on && name && <p className="text-ash mt-1">{t('check.last', { note: name })}</p>}
      </div>
    </Toy>
  );
}
