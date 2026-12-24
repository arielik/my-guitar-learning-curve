import { describe, expect, it } from 'vitest';
import { PARTS } from '../src/content/guitars';
import { lessonContent, lessonTexts } from '../src/content/lessons';
import en from '../src/i18n/lessons/en.json';
import es from '../src/i18n/lessons/es.json';
import termsEn from '../src/i18n/terms/en.json';
import { terms } from '../src/i18n';
import { lessons } from '../src/lib/curriculum';
import { viewFor } from '../src/lib/neck';
import { scores } from '../src/lib/scores';

describe('lessons', () => {
  it('exist for the whole curriculum, and only for it', () => {
    expect(Object.keys(lessonContent).toSorted()).toEqual(lessons.map((lesson) => lesson.id).toSorted());
    expect(Object.keys(en).toSorted()).toEqual(Object.keys(lessonContent).toSorted());
  });

  it.each(lessons.map((lesson) => lesson.id))('%s has every text and answerable questions', (id) => {
    for (const lang of ['en', 'es'] as const) {
      const texts = lessonTexts(lang, id);
      expect(Object.keys(texts.steps)).toEqual(lessonContent[id].steps.map((step) => step.id));
      lessonContent[id].quiz.forEach((question, i) => {
        const text = texts.quiz[i === 0 ? 'q1' : 'q2'];
        if (question.kind === 'choice') {
          expect(question.options).toContain(question.accept);
          for (const option of question.options) expect(text[option], `${id} ${option}`).toBeTruthy();
        } else if (question.kind === 'neck') {
          for (const [string, fret] of question.accept) {
            expect(string).toBeGreaterThanOrEqual(1);
            expect(string).toBeLessThanOrEqual(6);
            expect(fret).toBeGreaterThanOrEqual(question.view.from);
            expect(fret).toBeLessThanOrEqual(question.view.to);
          }
        } else expect(PARTS).toContain(question.accept);
      });
    }
    expect(Boolean(lessons.find((lesson) => lesson.id === id)!.score)).toBe(Boolean(lessonTexts('en', id).practice));
  });

  it('explains every glossary word, and links only to words that exist', () => {
    const ids = terms.map((term) => term.id);
    expect(Object.keys(termsEn).toSorted()).toEqual(ids.toSorted());
    for (const [, id] of JSON.stringify([en, es]).matchAll(/\[\[(\w+)/g)) expect(ids).toContain(id);
  });

  it('shows every note of every exercise on its neck', () => {
    for (const score of Object.values(scores)) {
      const view = viewFor(score.notes);
      for (const note of score.notes) {
        expect(note.fret).toBeGreaterThanOrEqual(view.from);
        expect(note.fret).toBeLessThanOrEqual(view.to);
      }
    }
  });
});
