import type { ReactNode } from 'react';
import { meaningOf, RichText } from '../components/RichText';
import { terms, useI18n } from '../i18n';
import { BeatGrid } from '../widgets/BeatGrid';
import { ChordLab, NoteExplorer, PowerChords, ScaleBox, TabDecoder } from '../widgets/NeckToys';
import { Tuner } from '../widgets/Tuner';

export function TunerPage() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-2xl pt-10">
      <h1 className="plate text-4xl sm:text-5xl">{t('tuner.label')}</h1>
      <p className="text-ash mt-3 mb-6">{t('tools.tunerHelp')}</p>
      <Tuner />
      <p className="mt-6">{t('tools.firstTime')} <a className="link" href="#/lesson/tune-up">{t('tools.tunerLesson')}</a></p>
    </div>
  );
}

const TOYS: { id: 'tab' | 'beat' | 'notes' | 'power' | 'chords' | 'scale'; toy: ReactNode }[] = [
  { id: 'tab', toy: <TabDecoder /> },
  { id: 'beat', toy: <BeatGrid patterns={['quarter', 'eighth', 'rock', 'gallop']} cells={16} /> },
  { id: 'notes', toy: <NoteExplorer /> },
  { id: 'power', toy: <PowerChords /> },
  { id: 'chords', toy: <ChordLab names={['Em', 'G', 'D', 'C']} /> },
  { id: 'scale', toy: <ScaleBox /> },
];

export function TheoryPage() {
  const { t } = useI18n();
  return (
    <div className="pt-10">
      <h1 className="plate text-4xl sm:text-5xl">{t('nav.theory')}</h1>
      <p className="text-ash mt-3 max-w-2xl">{t('tools.theoryHelp')}</p>
      <div className="mt-10 space-y-16">
        {TOYS.map(({ id, toy }) => (
          <section key={id} className="grid gap-x-12 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <h2 className="plate text-2xl">{t(`tools.${id}.title`)}</h2>
              <RichText className="text-ash mt-3" text={t(`tools.${id}.text`)} />
            </div>
            <div className="min-w-0">{toy}</div>
          </section>
        ))}
      </div>
    </div>
  );
}

export function WordsPage() {
  const { t, lang } = useI18n();
  const other = lang === 'es' ? 'en' : 'es';
  const sorted = terms.toSorted((a, b) => a[lang].localeCompare(b[lang], lang));
  return (
    <div className="pt-10">
      <h1 className="plate text-4xl sm:text-5xl">{t('nav.words')}</h1>
      <p className="text-ash mt-3 max-w-2xl">{t('tools.wordsHelp')}</p>
      <dl className="mt-8 grid gap-x-10 md:grid-cols-2">
        {sorted.map((term) => (
          <div key={term.id} className="border-line border-t py-4">
            <dt className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="text-lg font-bold">{term[lang]}</span>
              {term[other] !== term[lang] && <span lang={other} className="text-smoke text-sm">{term[other]}</span>}
            </dt>
            <dd className="text-ash mt-1">{meaningOf(lang, term.id)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
