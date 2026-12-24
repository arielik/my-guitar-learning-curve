import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pickLang } from '../src/lib/settings';

const root = new URL('../src/i18n/', import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(new URL(path, root), 'utf8')) as unknown;
const folders = readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => `${entry.name}/`);
const pairs = ['', ...folders].filter((folder) => readdirSync(new URL(folder, root)).includes('en.json'));

function flatten(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as object).flatMap(([key, child]) => flatten(child, path ? `${path}.${key}` : key));
}

/** Peninsular or "tú" forms that must not reach an Argentine reader. */
const NOT_ARGENTINE = [
  /\btú\b/i, /\bvosotros\b/i, /\bpuedes\b/i, /\btienes\b/i, /\bquieres\b/i, /\beres\b/i, /\bpulsa\b/i, /\bhaz\b/i,
  /\btoca (tu|la|el|una|un|las|los|cada|esta|este)\b/i, /\bescucha (tu|la|el|una|un|las|los|cómo)\b/i, /\bprueba\b/i, /\bmueve\b/i,
  /\bpastillas?\b/i, /\bpon (tu|la|el)\b/i, /\bafina (tu|la|el)\b/i, /\bordenador\b/i, /\bvale\b/i, /\baquí\b/i, /\bempieza\b/i, /\bcontigo\b/i, /\bti\b/i,
];

describe.each(pairs)('texts in src/i18n/%s', (folder) => {
  const en = flatten(read(`${folder}en.json`));
  const es = flatten(read(`${folder}es.json`));

  it('has the same keys in both languages', () => {
    expect(es.map(([key]) => key).toSorted()).toEqual(en.map(([key]) => key).toSorted());
  });

  it('has no empty text, and the same {values} in both languages', () => {
    const spanish = new Map(es);
    const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).toSorted();
    for (const [key, text] of en) {
      expect(text.trim(), key).not.toBe('');
      expect(spanish.get(key)?.trim(), key).toBeTruthy();
      expect(holes(spanish.get(key) ?? ''), key).toEqual(holes(text));
    }
  });

  it('speaks Argentine Spanish', () => {
    const wrong = es.filter(([, text]) => NOT_ARGENTINE.some((form) => form.test(text)));
    expect(wrong).toEqual([]);
  });
});

describe('language choice', () => {
  it('follows ?lang=, then the saved choice, then the browser', () => {
    expect(pickLang('?lang=en', 'es', ['es-AR'])).toBe('en');
    expect(pickLang('', 'en', ['es-AR'])).toBe('en');
    expect(pickLang('?lang=fr', undefined, ['es-MX', 'en'])).toBe('es');
    expect(pickLang('', undefined, ['pt-BR'])).toBe('en');
  });
});
