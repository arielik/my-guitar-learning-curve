import { useI18n } from '../i18n';
import { lessonIndex, lessons } from '../lib/curriculum';
import { NotFoundPage } from './NotFoundPage';

export function LessonPage({ id }: { id: string }) {
  const { t, loc } = useI18n();
  const index = lessonIndex(id);
  if (index < 0) return <NotFoundPage />;
  const lesson = lessons[index];
  return (
    <article className="max-w-2xl py-12">
      <p className="text-accent font-bold">{t('lesson.number', { n: index + 1, total: lessons.length })}</p>
      <h1 className="plate mt-2 text-4xl sm:text-5xl">{loc(lesson.title)}</h1>
      <p className="text-ash mt-5 text-lg">{loc(lesson.goal)}</p>
      <p className="panel mt-8 p-5">{t('lesson.writing')}</p>
    </article>
  );
}
