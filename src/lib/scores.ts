import type { Score } from './score';

const files = import.meta.glob<Score>('../../shared/scores/*.json', { eager: true, import: 'default' });

/** The exercises that ship with the course, by id. */
export const scores: Record<string, Score> = Object.fromEntries(Object.values(files).map((score) => [score.id, score]));
