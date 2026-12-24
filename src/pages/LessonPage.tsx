import { useEffect } from 'react';
import { Checks } from '../components/Checks';
import { Icon } from '../components/Icon';
import { Quiz } from '../components/Quiz';
import { RichText } from '../components/RichText';
import { ScorePlayer } from '../components/ScorePlayer';
import { lessonContent, lessonTexts } from '../content/lessons';
import { useI18n } from '../i18n';
import { lessonIndex, lessons } from '../lib/curriculum';
import { progress, setDone, useProgress } from '../lib/progress';
import { scores } from '../lib/scores';
import { NotFoundPage } from './NotFoundPage';

export function LessonPage({ id }: { id: string }) {
  const { t, loc, lang } = useI18n();
  const { done } = useProgress();
  const index = lessonIndex(id);
  useEffect(() => {
    if (index >= 0) progress.set({ last: id });
  }, [id, index]);
  if (index < 0) return <NotFoundPage />;

  const lesson = lessons[index];
  const content = lessonContent[id];
  const texts = lessonTexts(lang, id);
  const next = lessons[index + 1];
  const previous = lessons[index - 1];
  const isDone = done.includes(id);

  return (
    <article className="pt-10">
      <p className="text-accent font-bold">{t('lesson.number', { n: index + 1, total: lessons.length })}</p>
      <h1 className="plate mt-2 text-[clamp(2.1rem,6vw,3.75rem)]">{loc(lesson.title)}</h1>
      <p className="text-ash mt-4 text-lg">{loc(lesson.goal)}</p>

      <div className="mt-6 space-y-20">
        {content.steps.map((step, i) => {
          const text = texts.steps[step.id];
          return (
            <section key={step.id} aria-labelledby={step.id} className="border-line grid gap-x-12 gap-y-6 border-t pt-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <div className="lg:sticky lg:top-24 lg:self-start">
                <h2 id={step.id} className="plate flex gap-3 text-2xl sm:text-[1.75rem]"><span className="text-accent">{i + 1}</span>{text.title}</h2>
                <RichText text={text.text} className="text-ash mt-4" />
                {text.tip && <div className="border-accent mt-5 border-l-4 pl-4"><RichText text={text.tip} /></div>}
              </div>
              <div className="min-w-0 space-y-6">
                {step.widget}
                {text.checks && <Checks id={`${id}.${step.id}`} items={text.checks} />}
              </div>
            </section>
          );
        })}

        {lesson.score && (
          <section aria-labelledby="practice" className="border-line border-t pt-10">
            <h2 id="practice" className="plate text-2xl sm:text-3xl">{t('lesson.practice')}</h2>
            {texts.practice && <RichText text={texts.practice} className="text-ash mt-3 max-w-2xl" />}
            <div className="mt-6"><ScorePlayer score={scores[lesson.score]} startSpeed={lesson.pass?.speed === 1 ? 0.6 : (lesson.pass?.speed ?? 0.6)} /></div>
          </section>
        )}

        <div className="border-line border-t pt-10"><Quiz key={id} questions={content.quiz} texts={texts.quiz} onPass={() => setDone(id, true)} /></div>

        <section className="border-line grid gap-6 border-t pt-10 md:grid-cols-2" aria-label={t('lesson.end')}>
          <div className={`panel flex flex-col items-start p-5 ${isDone ? 'border-accent' : ''}`}>
            <h2 className="plate text-xl" aria-live="polite">{t(isDone ? 'lesson.doneTitle' : 'lesson.notDone')}</h2>
            <p className="text-ash mt-2">{t(isDone ? 'lesson.doneText' : 'lesson.notDoneText')}</p>
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
              {isDone && (next
                ? <a href={`#/lesson/${next.id}`} className="btn-main">{t('lesson.next', { title: loc(next.title) })} <Icon name="next" /></a>
                : <a href="#/" className="btn-main">{t('lesson.finish')}</a>)}
              <button type="button" className={isDone ? 'link min-h-11 text-sm' : 'btn-main'} onClick={() => setDone(id, !isDone)}>
                {t(isDone ? 'lesson.undo' : 'lesson.markDone')}
              </button>
            </div>
          </div>
          {lesson.game !== 'none' && (
            <div className="panel p-5">
              <h2 className="plate text-xl">{t('tutor.title')}</h2>
              <p className="text-ash mt-2">{t(lesson.game === 'score' ? 'tutor.score' : lesson.game === 'tuner' ? 'tutor.tuner' : lesson.game === 'audio-check' ? 'tutor.audio' : 'tutor.camera')}</p>
              <a href={`http://localhost:8000/?lang=${lang}#/lesson/${id}`} target="_blank" rel="noreferrer" className="btn-soft mt-5">{t('tutor.open')} <Icon name="next" /></a>
              <p className="text-smoke mt-3 text-sm">{t('tutor.install')} <a className="link" href="https://github.com/arielik/guitar-rock-gods">{t('tutor.how')}</a></p>
            </div>
          )}
        </section>

        <nav aria-label={t('lesson.around')} className="flex justify-between gap-4">
          {previous ? <a className="link inline-flex min-h-11 items-center gap-2" href={`#/lesson/${previous.id}`}><Icon name="back" className="size-4" />{loc(previous.title)}</a> : <span />}
          {next && <a className="link inline-flex min-h-11 items-center gap-2 text-right" href={`#/lesson/${next.id}`}>{loc(next.title)}<Icon name="next" className="size-4" /></a>}
        </nav>
      </div>
    </article>
  );
}
