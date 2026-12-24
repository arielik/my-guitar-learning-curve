import { Fragment } from 'react';
import { GuitarDrawing } from '../components/GuitarDrawing';
import { LINKS } from '../components/Header';
import { Icon } from '../components/Icon';
import { guitarById } from '../content/guitars';
import { useI18n } from '../i18n';
import { lessonIndex, lessons, nextLesson, stages, type Lesson } from '../lib/curriculum';
import { useProgress } from '../lib/progress';
import { useSettings } from '../lib/settings';

/** Where a real neck has its position dots. The course has 21 lessons and this neck has 21 frets. */
const DOTS = [3, 5, 7, 9, 12, 15, 17, 19, 21];
const GAUGES = [5, 4.2, 3.4, 2.4, 1.8, 1.3];

export function HomePage() {
  const { t, loc } = useI18n();
  const { done } = useProgress();
  const { guitar, leftHanded } = useSettings();
  const next = nextLesson(done);
  const count = lessons.filter((lesson) => done.includes(lesson.id)).length;

  return (
    <>
      <section className="relative grid gap-8 pt-12 pb-14 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:pt-20">
        <div>
          <h1 className="plate text-[clamp(2.4rem,6.2vw,4.4rem)] leading-[0.98]">{t('home.title')}</h1>
          <p className="text-ash mt-6 max-w-xl text-lg">{t('home.intro')}</p>
          <div className="panel mt-8 max-w-md p-5">
            <p className="text-ash text-sm font-medium">
              {count === 0 ? t('home.fresh') : next ? t('home.count', { done: count, total: lessons.length }) : t('home.finished')}
            </p>
            <p className="mt-1 text-xl font-bold">{loc((next ?? lessons[lessons.length - 1]).title)}</p>
            <a href={`#/lesson/${(next ?? lessons[lessons.length - 1]).id}`} className="btn-main mt-4 w-full text-lg">
              {count === 0 ? t('home.start') : next ? t('home.continue') : t('home.again')}
              <Icon name="next" />
            </a>
          </div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute top-0 right-10 -z-10 hidden lg:block">
          <GuitarDrawing guitar={guitarById(guitar)} mirrored={leftHanded} label="" className="h-[40rem] rotate-[14deg]" />
        </div>
      </section>

      <section aria-labelledby="map">
        <h2 id="map" className="plate text-2xl sm:text-3xl">{t('home.map')}</h2>
        <p className="text-ash mt-2 mb-6 max-w-xl">{t('home.mapHelp')}</p>
        <Nut />
        <ol>
          {stages.map((stage, s) => (
            <Fragment key={stage.id}>
              {stage.lessons.map((lesson, i) => (
                <FretRow key={lesson.id} lesson={lesson} stage={i === 0 ? t('home.stage', { n: s + 1, name: loc(stage.title) }) : undefined}
                  done={done.includes(lesson.id)} current={lesson.id === next?.id} lit={lit(lesson, done)} />
              ))}
            </Fragment>
          ))}
        </ol>
      </section>

      <section aria-labelledby="tools" className="mt-20">
        <h2 id="tools" className="plate text-2xl sm:text-3xl">{t('home.tools')}</h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LINKS.map(({ path, key }) => (
            <li key={path}><a href={`#/${path}`} className="panel hover:border-accent flex min-h-16 items-center justify-between p-4 text-lg font-bold">{t(key)}<Icon name="next" className="text-accent size-5" /></a></li>
          ))}
        </ul>
      </section>
    </>
  );
}

/** The strings glow from the nut down to the furthest finished lesson. */
function lit(lesson: Lesson, done: readonly string[]): boolean {
  const furthest = Math.max(-1, ...done.map(lessonIndex));
  return lessonIndex(lesson.id) <= furthest;
}

function Strings({ lit }: { lit: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-y-0 inset-x-[11%] flex justify-between">
      {GAUGES.map((width) => (
        <span key={width} className={`h-full ${lit ? 'bg-accent' : 'bg-nickel/70'}`}
          style={{ width, boxShadow: lit ? '0 0 10px var(--accent)' : '1px 0 2px #0009' }} />
      ))}
    </div>
  );
}

const NECK = 'relative w-[4.75rem] shrink-0 bg-gradient-to-r from-[#120d0c] via-[#251a17] to-[#120d0c] sm:w-32';

function Nut() {
  return (
    <div aria-hidden="true" className={`${NECK} h-9 rounded-t-md`}>
      <Strings lit={false} />
      <div className="absolute inset-x-0 bottom-0 h-2.5 rounded-sm bg-[#e9e0cc]" />
    </div>
  );
}

function FretRow({ lesson, stage, done, current, lit }: { lesson: Lesson; stage?: string; done: boolean; current: boolean; lit: boolean }) {
  const { t, loc } = useI18n();
  const number = lessonIndex(lesson.id) + 1;
  return (
    <li className="flex gap-4 sm:gap-8">
      <div aria-hidden="true" className={NECK}>
        {DOTS.includes(number) && (
          <div className="absolute inset-0 flex items-center justify-evenly">
            {(number === 12 ? [0, 1] : [0]).map((dot) => <span key={dot} className="size-4 rounded-full bg-[#d9d2c3]/80 sm:size-5" />)}
          </div>
        )}
        <Strings lit={lit} />
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-b from-[#e8e7ea] to-[#77767c]" />
      </div>
      <div className="min-w-0 grow py-3">
        {stage && <h3 className="text-accent pt-5 pb-2 text-sm font-bold">{stage}</h3>}
        <a href={`#/lesson/${lesson.id}`}
          className={`group flex items-center gap-4 rounded-xl border p-3 sm:p-4 ${current ? 'border-accent bg-cab' : 'hover:bg-cab border-transparent'}`}>
          <span className={`grid size-10 shrink-0 place-items-center rounded-full font-mono font-bold ${done ? 'bg-accent text-accent-ink' : 'border-line text-ash border'}`}>
            {done ? <Icon name="check" /> : number}
          </span>
          <span className="min-w-0">
            <span className="block text-lg leading-tight font-bold">{loc(lesson.title)}</span>
            <span className="text-ash mt-1 block text-[0.95rem] leading-snug">{loc(lesson.goal)}</span>
            {done && <span className="sr-only">{t('home.done')}</span>}
          </span>
          {current && <Icon name="next" className="text-accent ml-auto hidden size-6 sm:block" />}
        </a>
      </div>
    </li>
  );
}
