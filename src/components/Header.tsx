import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { useRoute } from '../lib/router';
import { chooseLang, settings, useSettings, type Accent } from '../lib/settings';
import { Icon } from './Icon';

const ACCENTS: Accent[] = ['gold', 'cyan', 'amber'];
const DOT: Record<Accent, string> = { gold: '#ffc53d', cyan: '#3fe3ea', amber: '#ff8b3d' };
export const LINKS = [
  { path: 'player', key: 'nav.player' },
  { path: 'tuner', key: 'nav.tuner' },
  { path: 'theory', key: 'nav.theory' },
  { path: 'words', key: 'nav.words' },
] as const;

export function Header() {
  const { t, lang } = useI18n();
  const route = useRoute().parts[0] ?? '';
  return (
    <header className="bg-stage/90 border-line sticky top-0 z-30 border-b backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <a href="#/" className="flex items-center gap-2 font-bold whitespace-nowrap">
          <Icon name="pick" className="text-accent size-6" />
          <span className="plate text-[0.95rem] sm:text-base">{t('site.name')}</span>
        </a>
        <nav aria-label={t('nav.label')} className="ml-4 hidden gap-1 md:flex">
          {LINKS.map(({ path, key }) => (
            <a key={path} href={`#/${path}`} aria-current={route === path ? 'page' : undefined}
              className="text-ash hover:text-bone aria-[current=page]:text-accent rounded-md px-3 py-2 text-[0.95rem] font-medium">
              {t(key)}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div role="group" aria-label={t('settings.language')} className="border-line flex overflow-hidden rounded-lg border font-mono text-sm">
            {(['es', 'en'] as const).map((code) => (
              <button key={code} type="button" lang={code} aria-pressed={lang === code} onClick={() => chooseLang(code)}
                aria-label={code === 'es' ? 'Español' : 'English'}
                className="text-ash aria-pressed:bg-accent aria-pressed:text-accent-ink h-10 w-11 font-bold uppercase">
                {code}
              </button>
            ))}
          </div>
          <SettingsMenu />
        </div>
      </div>
    </header>
  );
}

function SettingsMenu() {
  const { t } = useI18n();
  const value = useSettings();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button ref={button} type="button" aria-expanded={open} aria-label={t('settings.title')} onClick={() => setOpen(!open)}
        className="border-line hover:border-smoke grid size-10 place-items-center rounded-lg border">
        <Icon name="menu" className="size-5 md:hidden" />
        <Icon name="knob" className="size-5 max-md:hidden" />
      </button>
      {open && (
        <div className="panel absolute right-0 mt-2 max-h-[80dvh] w-72 space-y-5 overflow-y-auto p-4 shadow-2xl">
          <nav aria-label={t('nav.label')} className="border-line grid border-b pb-3 md:hidden">
            {[{ path: '', key: 'nav.home' } as const, ...LINKS].map(({ path, key }) => (
              <a key={path} href={`#/${path}`} onClick={() => setOpen(false)} className="hover:bg-cab-2 flex min-h-11 items-center rounded-md px-2 font-semibold">{t(key)}</a>
            ))}
          </nav>
          <fieldset>
            <legend className="mb-2 font-semibold">{t('settings.light')}</legend>
            <div className="grid gap-1">
              {ACCENTS.map((accent) => (
                <label key={accent} className="hover:bg-cab-2 flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-2">
                  <input type="radio" name="accent" checked={value.accent === accent} onChange={() => settings.set({ accent })} className="accent-accent size-4" />
                  <span className="size-3 rounded-full" style={{ background: DOT[accent] }} />
                  {t(`settings.accents.${accent}`)}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex cursor-pointer items-start gap-3 px-2">
            <input type="checkbox" checked={value.leftHanded} onChange={(event) => settings.set({ leftHanded: event.target.checked })} className="accent-accent mt-1 size-4 shrink-0" />
            <span>
              <span className="font-semibold">{t('settings.lefty')}</span>
              <span className="text-ash block text-sm">{t('settings.leftyHelp')}</span>
            </span>
          </label>
          <label className="block px-2">
            <span className="font-semibold">{t('settings.volume')}</span>
            <input type="range" min={0} max={1} step={0.05} value={value.volume} onChange={(event) => settings.set({ volume: Number(event.target.value) })} className="accent-accent mt-2 w-full" />
          </label>
        </div>
      )}
    </div>
  );
}
