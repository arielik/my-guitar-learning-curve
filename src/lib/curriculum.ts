import data from '../../shared/curriculum.json';
import type { Localized } from './score';

export interface Lesson {
  id: string;
  title: Localized;
  goal: Localized;
  game: 'none' | 'score' | 'tuner' | 'audio-check' | 'camera-check';
  score?: string;
  pass?: { accuracy: number; speed: number };
}

export interface Stage {
  id: string;
  title: Localized;
  lessons: Lesson[];
}

export const stages = data.stages as Stage[];
export const lessons: Lesson[] = stages.flatMap((stage) => stage.lessons);
export const lessonIndex = (id: string) => lessons.findIndex((lesson) => lesson.id === id);
export const nextLesson = (done: readonly string[]) => lessons.find((lesson) => !done.includes(lesson.id));
