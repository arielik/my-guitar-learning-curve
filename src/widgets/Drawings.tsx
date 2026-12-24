import { useState, type ReactNode } from 'react';
import { GuitarDrawing } from '../components/GuitarDrawing';
import { Icon } from '../components/Icon';
import { guitarById } from '../content/guitars';
import { useI18n } from '../i18n';
import { phrase } from '../lib/audio/engine';
import { FINGER_COLORS } from '../lib/neck';
import { useSettings } from '../lib/settings';
import { Choices, Says, Slider, Toy } from './parts';

const SKIN = '#8a6b5f';
const DARK_SKIN = '#6b5148';

const POINTS = [
  { id: 'back', x: 250, y: 196 },
  { id: 'thigh', x: 176, y: 412 },
  { id: 'neck', x: 470, y: 232 },
  { id: 'shoulder', x: 178, y: 176 },
  { id: 'wrist', x: 400, y: 288 },
  { id: 'arm', x: 146, y: 292 },
] as const;

/** Someone sitting down to play. Each number is one thing to check. */
export function Posture() {
  const { t } = useI18n();
  const { guitar, leftHanded } = useSettings();
  const [point, setPoint] = useState<(typeof POINTS)[number]['id']>('back');
  const flip = leftHanded ? { transform: 'scaleX(-1)' } : undefined;
  return (
    <Toy label={t('posture.label')}>
      <svg viewBox="40 20 540 560" className="mx-auto block w-full max-w-md" aria-hidden="true" style={flip}>
        <rect x="170" y="404" width="160" height="20" rx="8" fill="#4a424f" />
        <path d="M190 424 170 566M310 424l20 142M186 500h128" stroke="#4a424f" strokeWidth="10" strokeLinecap="round" />
        <path d="M232 396C200 400 176 414 164 430L158 552M276 396c34 2 58 14 72 32l6 124" fill="none" stroke="#34405a" strokeWidth="46" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M136 566h44M340 566h44" stroke="#e9e0cc" strokeWidth="18" strokeLinecap="round" />
        <path d="M236 118h28v40h-28Z" fill={DARK_SKIN} />
        <path d="M192 158c30-14 88-14 118 0 18 10 22 30 18 54l-22 150c-2 26-10 42-24 42h-66c-14 0-20-16-22-42L172 212c-4-24 2-44 20-54Z" fill="#7d2f2a" />
        <path d="M206 84c0-32 20-50 46-50s44 18 44 48c0 28-18 52-46 52-26 0-44-24-44-50Z" fill={SKIN} />
        <path d="M200 92c-8-44 22-68 54-66 34 0 56 26 46 62-8-20-22-28-44-30-22 2-42 8-56 34Z" fill="#241a17" />
        {/* The fretting arm goes behind the neck. */}
        <path d="M318 184C350 220 392 280 398 322" fill="none" stroke="#7d2f2a" strokeWidth="38" strokeLinecap="round" />
        <path d="M398 326 404 276" stroke={SKIN} strokeWidth="26" strokeLinecap="round" />
        <g transform="translate(225 340) rotate(68) scale(.52) translate(-180 -660)">
          <svg x="20" y="0" width="320" height="860" overflow="visible"><GuitarDrawing guitar={guitarById(guitar)} mirrored={false} label="" /></svg>
        </g>
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M${392 + i * 12} ${254 - i * 5}l6 17`} stroke={SKIN} strokeWidth="10" strokeLinecap="round" />)}
        <path d="M184 184C152 214 134 262 138 292" fill="none" stroke="#7d2f2a" strokeWidth="38" strokeLinecap="round" />
        <path d="M140 296 204 332" stroke={SKIN} strokeWidth="26" strokeLinecap="round" />
        <circle cx="212" cy="336" r="17" fill={SKIN} />
        <path d="M218 346l8 14 5-15Z" fill="var(--accent)" />
        {POINTS.map(({ id, x, y }, i) => (
          <g key={id} className="cursor-pointer" onClick={() => setPoint(id)}>
            <circle cx={x} cy={y} r="19" fill={id === point ? 'var(--accent)' : '#0d0c0e'} stroke="var(--accent)" strokeWidth="3" />
            <text x={leftHanded ? -x : x} y={y + 7} transform={leftHanded ? 'scale(-1 1)' : undefined} textAnchor="middle" fontSize="19" fontWeight="800" fill={id === point ? 'var(--accent-ink)' : '#f1eadc'}>{i + 1}</text>
          </g>
        ))}
      </svg>
      <div className="mt-4"><Choices label={t('posture.label')} options={POINTS.map((item) => item.id)} value={point} onChange={setPoint} name={(id) => `${POINTS.findIndex((item) => item.id === id) + 1}. ${t(`posture.${id}.name`)}`} /></div>
      <Says title={t(`posture.${point}.name`)}><p>{t(`posture.${point}.text`)}</p></Says>
    </Toy>
  );
}

/** Three moves to hold a pick, then how much of it should show. */
export function PickGrip() {
  const { t } = useI18n();
  const { leftHanded } = useSettings();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [tip, setTip] = useState(30);
  const amount = tip < 22 ? 'little' : tip > 52 ? 'much' : 'right';
  const y = step === 3 ? 96 + tip : 146;
  return (
    <Toy label={t('grip.label')}>
      <Choices label={t('grip.steps')} options={[1, 2, 3] as const} value={step} onChange={setStep} name={(n) => t('grip.step', { n })} />
      <svg viewBox="0 0 400 250" className="mx-auto mt-4 block w-full max-w-md" aria-hidden="true" style={leftHanded ? { transform: 'scaleX(-1)' } : undefined}>
        {/* The other fingers and the back of the hand. */}
        <path d="M250 60C300 40 400 50 400 50V230C340 236 290 232 262 214 236 196 226 90 250 60Z" fill={DARK_SKIN} stroke="#0d0c0e" strokeWidth="3" />
        {[0, 1, 2].map((i) => <path key={i} d={`M${262 + i * 6} ${150 + i * 26}h58`} stroke="#0d0c0e" strokeOpacity="0.4" strokeWidth="3" strokeLinecap="round" />)}
        {/* Index finger, curled: its last joint points sideways. */}
        <path d={step === 1 ? 'M330 96C280 84 214 82 176 104 158 118 168 144 194 144 226 142 250 146 280 150' : 'M330 100C280 88 208 86 168 106 150 120 160 146 188 146 222 144 250 148 280 152'} fill="none" stroke="#0d0c0e" strokeWidth="42" strokeLinecap="round" strokeLinejoin="round" />
        <path d={step === 1 ? 'M330 96C280 84 214 82 176 104 158 118 168 144 194 144 226 142 250 146 280 150' : 'M330 100C280 88 208 86 168 106 150 120 160 146 188 146 222 144 250 148 280 152'} fill="none" stroke={SKIN} strokeWidth="37" strokeLinecap="round" strokeLinejoin="round" />
        {step >= 2 && <path d={`M168 ${y + 48}C150 ${y + 26} 132 ${y + 2} 134 ${y - 22} 138 ${y - 42} 198 ${y - 42} 202 ${y - 22} 204 ${y + 2} 186 ${y + 26} 168 ${y + 48}Z`} fill="var(--accent)" stroke="#0d0c0e" strokeWidth="3" />}
        {step === 3 && (
          <>
            <path d="M356 44C300 46 240 74 176 116" stroke="#0d0c0e" strokeWidth="53" strokeLinecap="round" fill="none" />
            <path d="M356 44C300 46 240 74 176 116" stroke="#9a786b" strokeWidth="47" strokeLinecap="round" fill="none" />
            <path d="M158 112c2-14 20-22 34-16 6 8-2 22-14 26-12 4-20 0-20-10Z" fill="#c9a697" />
          </>
        )}
      </svg>
      {step === 3 && <Slider label={t('grip.tip')} min={8} max={78} step={1} value={tip} onChange={setTip} text={t(`grip.${amount}`)} />}
      <Says><p className="text-bone">{t(step === 1 ? 'grip.one' : step === 2 ? 'grip.two' : 'grip.three')}</p>{step === 3 && <p className={`mt-2 font-semibold ${amount === 'right' ? 'text-good' : ''}`}>{t(`grip.${amount}`)}</p>}</Says>
    </Toy>
  );
}

const TIPS: [x: number, y: number][] = [[132, 52], [190, 28], [246, 40], [296, 84]];

/** The numbers every tab and chord chart uses for the fretting hand. */
export function FingerNumbers() {
  const { t } = useI18n();
  const { leftHanded } = useSettings();
  const [finger, setFinger] = useState<1 | 2 | 3 | 4>(1);
  return (
    <Toy label={t('fingers.label')}>
      <svg viewBox="0 0 400 330" className="mx-auto block w-full max-w-sm" aria-hidden="true" style={leftHanded ? { transform: 'scaleX(-1)' } : undefined}>
        <path d="M66 214 128 262" stroke={DARK_SKIN} strokeWidth="46" strokeLinecap="round" />
        <path d="M118 208C130 190 280 186 296 206 312 236 300 300 280 330H150C120 300 108 240 118 208Z" fill={DARK_SKIN} />
        {TIPS.map(([x, y], i) => (
          <g key={x} className="cursor-pointer" onClick={() => setFinger((i + 1) as 1)}>
            <path d={`M${x} ${y}L${142 + i * 44} 222`} stroke={i + 1 === finger ? SKIN : DARK_SKIN} strokeWidth="42" strokeLinecap="round" />
            <circle cx={x} cy={y} r="18" fill={FINGER_COLORS[i + 1]} opacity={i + 1 === finger ? 1 : 0.7} />
            <text x={leftHanded ? -x : x} y={y + 7} transform={leftHanded ? 'scale(-1 1)' : undefined} textAnchor="middle" fontSize="20" fontWeight="800" fill="#17110a">{i + 1}</text>
          </g>
        ))}
      </svg>
      <div className="mt-4"><Choices label={t('fingers.label')} options={[1, 2, 3, 4] as const} value={finger} onChange={setFinger} name={(n) => `${n} · ${t(`fingers.f${n}`)}`} /></div>
      <Says title={`${finger} · ${t(`fingers.f${finger}`)}`}><p>{t(`fingers.about${finger}`)}</p></Says>
    </Toy>
  );
}

const PATH = ['string', 'pickup', 'cable', 'amp', 'ear'] as const;
const PATH_ICON: Record<(typeof PATH)[number], ReactNode> = {
  string: <path d="M4 24Q16 12 28 24T52 24" fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinecap="round" />,
  pickup: <><rect x="8" y="14" width="40" height="20" rx="4" fill="none" stroke="currentColor" strokeWidth="3" />{[15, 22, 28, 35, 41].map((x) => <circle key={x} cx={x} cy="24" r="2.300" fill="currentColor" />)}</>,
  cable: <path d="M4 30h9v-8H4zM13 26c16 0 6 14 18 12s2-28 14-24h7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />,
  amp: <><rect x="8" y="6" width="40" height="38" rx="4" fill="none" stroke="currentColor" strokeWidth="3" /><circle cx="28" cy="29" r="9" fill="none" stroke="currentColor" strokeWidth="3" />{[16, 24, 32, 40].map((x) => <circle key={x} cx={x} cy="13" r="1.800" fill="currentColor" />)}</>,
  ear: <path d="M18 22c0-10 6-15 13-15s12 6 12 13c0 9-9 10-9 18 0 5-7 6-10 2M24 23c0-6 3-9 7-9s6 3 6 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />,
};

/** The same chord unplugged, clean and distorted. */
export function SignalPath() {
  const { t } = useI18n();
  const [mode, setMode] = useState<'unplugged' | 'clean' | 'drive'>('unplugged');
  const play = (next: typeof mode) => {
    setMode(next);
    const chord = next === 'drive' ? [40, 47, 52] : [40, 47, 52, 55, 59, 64];
    void phrase(chord.map((midi, i) => ({ midi, at: i * 0.03, duration: 2.4, tone: next === 'drive' ? 'drive' : 'clean', gain: next === 'unplugged' ? 0.07 : 0.75, knob: 1, pickup: 'bridge' })));
  };
  const lit = (id: (typeof PATH)[number]) => mode !== 'unplugged' || id === 'string' || id === 'ear';
  return (
    <Toy label={t('signal.label')}>
      <ol className="flex items-start justify-between gap-1">
        {PATH.map((id) => (
          <li key={id} className={`flex min-w-0 flex-1 flex-col items-center text-center text-xs sm:text-sm ${lit(id) ? 'text-accent' : 'text-smoke'}`}>
            <svg viewBox="0 0 56 48" className="w-full max-w-16" aria-hidden="true">{PATH_ICON[id]}</svg>
            <span className="mt-1">{t(`signal.${id}`)}</span>
          </li>
        ))}
      </ol>
      <div className="mt-5"><Choices label={t('signal.pick')} options={['unplugged', 'clean', 'drive'] as const} value={mode} onChange={play} name={(id) => <><Icon name="sound" className="size-4" /> {t(`signal.modes.${id}.name`)}</>} /></div>
      <Says><p>{t(`signal.modes.${mode}.text`)}</p></Says>
    </Toy>
  );
}

const WAYS = ['amp', 'mini', 'interface', 'nothing'] as const;
type Way = (typeof WAYS)[number];
const STEPS = ['s1', 's2', 's3', 's4'] as const;

/** Pick what you own and get the steps for it, in order. */
export function Connections() {
  const { t } = useI18n();
  const [way, setWay] = useState<Way>('amp');
  return (
    <Toy label={t('connect.label')}>
      <p className="mb-3 font-semibold">{t('connect.ask')}</p>
      <Choices label={t('connect.ask')} options={WAYS} value={way} onChange={setWay} name={(id) => t(`connect.${id}.name`)} />
      <ol className="mt-5 space-y-3">
        {STEPS.map((step, i) => (
          <li key={step} className="flex gap-3">
            <span className="border-accent text-accent grid size-8 shrink-0 place-items-center rounded-full border-2 font-mono font-bold">{i + 1}</span>
            <span className="pt-0.5">{t(`connect.${way}.${step}`)}</span>
          </li>
        ))}
      </ol>
      <p className="border-line mt-5 border-t pt-4"><strong>{t('connect.mac')}</strong> {t(`connect.${way}.mac`)}</p>
      <p className="text-bad mt-4 flex gap-2"><Icon name="warn" className="mt-0.5 size-5" /> <span>{t('connect.never')}</span></p>
    </Toy>
  );
}
