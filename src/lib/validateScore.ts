import type { ValidateFunction } from 'ajv';
import type { Score, Technique } from './score';

export type ImportResult =
  | { ok: true; score: Score }
  | { ok: false; reason: 'big' | 'json' | 'version' | 'invalid'; detail?: string };

const MAX_BYTES = 4_000_000;
const EPS = 0.001;
const LEGATO: Technique[] = ['hammerOn', 'pullOff', 'slide'];

/** The rules JSON Schema cannot express. They match shared/scripts/validate.mjs, and a test keeps them together. */
export function brokenRules(score: Score): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const last: Record<number, Score['notes'][number]> = {};
  let previous: Score['notes'][number] | null = null;
  for (const note of score.notes) {
    const before = last[note.string];
    if (ids.has(note.id)) errors.push(`${note.id}: duplicate id`);
    ids.add(note.id);
    if (previous) {
      if (note.startTime < previous.startTime) errors.push(`${note.id}: notes must be sorted by startTime`);
      if (note.startTime === previous.startTime && note.string > previous.string) errors.push(`${note.id}: inside a chord, order from string 6 to string 1`);
      if (note.startTime !== previous.startTime && note.startTime - previous.startTime < 0.005) errors.push(`${note.id}: chord notes must share exactly the same startTime`);
    }
    if (before && before.startTime + before.duration > note.startTime + EPS) errors.push(`${note.id}: overlaps ${before.id} on string ${note.string}`);
    if (note.fret === 0 && note.finger) errors.push(`${note.id}: an open string has no finger`);
    if (note.techniques?.some((technique) => LEGATO.includes(technique)) && !before) errors.push(`${note.id}: needs an earlier note on the same string`);
    if (Boolean(note.bendSemitones) !== Boolean(note.techniques?.includes('bend'))) errors.push(`${note.id}: bend and bendSemitones go together`);
    if (note.startTime + note.duration > score.length + EPS) errors.push(`${note.id}: rings past the end`);
    last[note.string] = note;
    previous = note;
  }
  for (const section of score.sections ?? []) if (section.endTime <= section.startTime || section.endTime > score.length + EPS) errors.push(`section ${section.id}: bad range`);
  if (score.beatTimes?.some((time, i, all) => i > 0 && time <= all[i - 1])) errors.push('beatTimes must increase');
  return errors;
}

let schema: Promise<ValidateFunction<Score>> | null = null;
/** The validator is heavy, so it only loads when someone opens a file. */
const loadSchema = () =>
  (schema ??= Promise.all([import('ajv/dist/2020.js'), import('../../shared/score.schema.json')]).then(([{ Ajv2020 }, json]) =>
    new Ajv2020({ strict: false }).compile<Score>(json.default)));

/** Reads a file someone else made. Nothing in it is trusted until it passes every check. */
export async function readScore(text: string): Promise<ImportResult> {
  if (text.length > MAX_BYTES) return { ok: false, reason: 'big' };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'json' };
  }
  const version = (data as { schemaVersion?: unknown } | null)?.schemaVersion;
  if (typeof version === 'string' && !version.startsWith('1.')) return { ok: false, reason: 'version', detail: version };
  const check = await loadSchema();
  if (!check(data)) {
    const [error] = check.errors ?? [];
    return { ok: false, reason: 'invalid', detail: `${error?.instancePath || '/'} ${error?.message ?? ''}`.trim() };
  }
  const [broken] = brokenRules(data);
  return broken ? { ok: false, reason: 'invalid', detail: broken } : { ok: true, score: data };
}
