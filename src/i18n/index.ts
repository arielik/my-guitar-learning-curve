import { useMemo } from 'react';
import glossary from '../../shared/glossary.json';
import { noteName, type Localized } from '../lib/score';
import { useSettings, type Lang } from '../lib/settings';
import siteEn from './en.json';
import siteEs from './es.json';
import widgetsEn from './widgets/en.json';
import widgetsEs from './widgets/es.json';

const en = { ...siteEn, ...widgetsEn };
const es: typeof en = { ...siteEs, ...widgetsEs };

type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

export type TextKey = Leaves<typeof en>;
export type Values = Record<string, string | number>;

function lookup(dict: unknown, key: string): string {
  let value = dict;
  for (const part of key.split('.')) value = (value as Record<string, unknown> | undefined)?.[part];
  return typeof value === 'string' ? value : key;
}

export function translate(lang: Lang, key: TextKey, values?: Values): string {
  const text = lookup(lang === 'es' ? es : en, key);
  return values ? text.replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all)) : text;
}

export const terms = glossary.terms as { id: string; en: string; es: string; note?: string }[];

export function useI18n() {
  const { lang } = useSettings();
  return useMemo(
    () => ({
      lang,
      t: (key: TextKey, values?: Values) => translate(lang, key, values),
      loc: (text: Localized) => text[lang],
      note: (midi: number) => noteName(midi, lang),
    }),
    [lang],
  );
}
