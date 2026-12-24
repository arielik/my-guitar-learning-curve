import { GuitarDrawing } from '../components/GuitarDrawing';
import { Icon } from '../components/Icon';
import { guitarById, guitars } from '../content/guitars';
import { useI18n, type TextKey } from '../i18n';
import { audition } from '../lib/audio/engine';
import { settings, useSettings } from '../lib/settings';
import { Toy } from './parts';

/** An E5 power chord, then the open strings above it: enough to hear a guitar's character. */
const RIFF = [40, 47, 52];

export function GuitarPicker() {
  const { t } = useI18n();
  const { guitar: chosen, leftHanded } = useSettings();
  const guitar = guitarById(chosen);
  const text = (part: string) => t(`guitars.${guitar.id}.${part}` as TextKey);
  const humbucker = guitar.pickups.some((pickup) => pickup.kind === 'humbucker');

  const facts: [string, string][] = [
    [t('guitars.facts.pickups'), t(humbucker ? 'guitars.facts.humbuckers' : 'guitars.facts.singles', { n: guitar.pickups.length })],
    [t('guitars.facts.scale'), t('guitars.facts.inches', { cm: (guitar.scaleInches * 2.54).toFixed(1), inches: guitar.scaleInches })],
    [t('guitars.facts.frets'), String(guitar.frets)],
    [t('guitars.facts.bridge'), t(guitar.bridge === 'tremolo' ? 'guitars.facts.tremolo' : 'guitars.facts.fixed')],
  ];

  return (
    <Toy label={t('guitars.pick')}>
      <div role="radiogroup" aria-label={t('guitars.pick')} className="-mx-1 grid grid-cols-3 gap-2 px-1 sm:grid-cols-6">
        {guitars.map((item) => (
          <label key={item.id} className="border-line has-checked:border-accent has-checked:bg-cab-2 hover:border-smoke has-focus-visible:outline-accent flex cursor-pointer flex-col items-center rounded-xl border p-2 text-center has-focus-visible:outline-3">
            <input type="radio" name="guitar" className="sr-only" checked={item.id === guitar.id} onChange={() => settings.set({ guitar: item.id })} />
            <GuitarDrawing guitar={item} mirrored={leftHanded} label="" className="h-32 sm:h-40" />
            <span className="text-ash mt-2 text-xs">{item.brand}</span>
            <span className="text-sm leading-tight font-bold">{item.name}</span>
          </label>
        ))}
      </div>
      <div className="mt-6" aria-live="polite">
        <h3 className="plate text-2xl">{guitar.brand} {guitar.name}</h3>
        <p className="text-ash mt-1 text-sm">{guitar.year ? t('guitars.since', { year: guitar.year }) : t('guitars.starter')}</p>
        <p className="mt-3">{text('about')}</p>
        <dl className="border-line mt-4 grid gap-x-6 border-t sm:grid-cols-2">
          {facts.map(([name, value]) => (
            <div key={name} className="border-line flex justify-between gap-4 border-b py-2">
              <dt className="text-ash">{name}</dt>
              <dd className="text-right font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4"><strong>{t('guitars.good')}</strong> {text('good')}</p>
        <p className="mt-2"><strong>{t('guitars.watch')}</strong> {text('watch')}</p>
        <p className="mt-2"><strong>{t('guitars.heard')}</strong> {text('heard')}</p>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" className="btn-main" onClick={() => void audition(RIFF, { duration: 2.6, double: humbucker, tone: 'drive', strum: 0.03, gain: 0.8 })}>
          <Icon name="sound" /> {t('guitars.hear')}
        </button>
        <a className="link text-sm" href={guitar.source} target="_blank" rel="noreferrer">{t('guitars.source')}</a>
      </div>
      <p className="text-smoke mt-4 text-sm">{t('guitars.note')}</p>
    </Toy>
  );
}
