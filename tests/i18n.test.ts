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
  /(?<!\p{L})(tú|vosotros|vuestr[oa]s?|puedes|tienes|quieres|eres|sabes|haces|pulsa|haz|contigo|ti|aquí|ordenador|vale|pastillas?)(?!\p{L})/iu,
  // Commands to "tú", at the start of a sentence. In the middle, the same words are usually just verbs or nouns.
  /(^|[.:!?…] |¡)(Toca|Escucha|Mueve|Prueba|Empieza|Pon|Afina|Usa|Elige|Mira|Arrastra|Cuenta|Baja|Sube|Deja|Vuelve|Apoya|Pisa|Repite|Intenta|Abre|Practica|Sigue|Busca|Piensa|Recuerda)(?!\p{L}| (previa|se|de)(?!\p{L}))/u,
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
