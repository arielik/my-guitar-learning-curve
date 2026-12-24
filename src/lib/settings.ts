import { createStore, load, save, useStore } from './store';

export type Lang = 'en' | 'es';
export type Accent = 'gold' | 'cyan' | 'amber';
export type Tone = 'clean' | 'drive';

export interface Settings {
  lang: Lang;
  leftHanded: boolean;
  accent: Accent;
  tone: Tone;
  volume: number;
  /** The guitar drawn in the lessons. */
  guitar: string;
}

const KEY = 'guitar.settings';

/** `?lang=` wins, then the saved choice, then the browser. Any Spanish gives Argentine Spanish. */
export function pickLang(search: string, saved: unknown, browser: readonly string[]): Lang {
  const asked = new URLSearchParams(search).get('lang');
  if (asked === 'es' || asked === 'en') return asked;
  if (saved === 'es' || saved === 'en') return saved;
  return browser[0]?.toLowerCase().startsWith('es') ? 'es' : 'en';
}

function initial(): Settings {
  const saved = load<Partial<Settings>>(KEY, {}) ?? {};
  const inBrowser = typeof window !== 'undefined';
  return {
    lang: inBrowser ? pickLang(window.location.search, saved.lang, navigator.languages ?? [navigator.language]) : 'en',
    leftHanded: saved.leftHanded === true,
    accent: saved.accent === 'cyan' || saved.accent === 'amber' ? saved.accent : 'gold',
    tone: saved.tone === 'drive' ? 'drive' : 'clean',
    volume: typeof saved.volume === 'number' && saved.volume >= 0 && saved.volume <= 1 ? saved.volume : 0.8,
    guitar: typeof saved.guitar === 'string' ? saved.guitar : 'grg131dx',
  };
}

export const settings = createStore<Settings>(initial(), (value) => {
  save(KEY, value);
  applyToPage(value);
});

export function applyToPage(value: Settings): void {
  document.documentElement.lang = value.lang === 'es' ? 'es-AR' : 'en';
  document.documentElement.dataset.accent = value.accent;
}

/** Chooses a language and drops `?lang=` from the address, so a reload keeps the new choice. */
export function chooseLang(lang: Lang): void {
  const url = new URL(window.location.href);
  if (url.searchParams.has('lang')) {
    url.searchParams.delete('lang');
    window.history.replaceState(null, '', url);
  }
  settings.set({ lang });
}

export const useSettings = () => useStore(settings);
