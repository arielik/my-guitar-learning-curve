import { ScorePlayer } from '../components/ScorePlayer';
import { useI18n } from '../i18n';
import { lessonIndex, lessons } from '../lib/curriculum';
import { scores } from '../lib/scores';
import { NotFoundPage } from './NotFoundPage';

export function LessonPage({ id }: { id: string }) {
  const { t, loc } = useI18n();
  const index = lessonIndex(id);
  if (index < 0) return <NotFoundPage />;
  const lesson = lessons[index];
  return (
    <article className="py-12">
      <p className="text-accent font-bold">{t('lesson.number', { n: index + 1, total: lessons.length })}</p>
      <h1 className="plate mt-2 text-4xl sm:text-5xl">{loc(lesson.title)}</h1>
      <p className="text-ash mt-5 text-lg">{loc(lesson.goal)}</p>
      {lesson.score && <div className="mt-8"><ScorePlayer score={scores[lesson.score]} startSpeed={0.6} /></div>}
      <p className="panel mt-8 p-5">{t('lesson.writing')}</p>
    </article>
  );
}
