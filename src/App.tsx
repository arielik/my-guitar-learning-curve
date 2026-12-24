import { useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { useI18n } from './i18n';
import { useRoute } from './lib/router';
import { HomePage } from './pages/HomePage';
import { LessonPage } from './pages/LessonPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PlayerPage } from './pages/PlayerPage';
import { TheoryPage, TunerPage, WordsPage } from './pages/ToolPages';

function Page({ parts }: { parts: string[] }) {
  switch (parts[0]) {
    case undefined:
      return <HomePage />;
    case 'lesson':
      return <LessonPage key={parts[1]} id={parts[1] ?? ''} />;
    case 'player':
      return <PlayerPage />;
    case 'tuner':
      return <TunerPage />;
    case 'theory':
      return <TheoryPage />;
    case 'words':
      return <WordsPage />;
    default:
      return <NotFoundPage />;
  }
}

export function App() {
  const { t } = useI18n();
  const { parts } = useRoute();
  const path = parts.join('/');
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [path]);

  return (
    <>
      <a href="#main" className="btn-main sr-only z-50 focus:not-sr-only focus:fixed focus:top-3 focus:left-3" onClick={(event) => {
        event.preventDefault();
        main.current?.focus();
      }}>
        {t('nav.skip')}
      </a>
      <Header />
      <main ref={main} tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 outline-none sm:px-6">
        <Page parts={parts} />
      </main>
      <footer className="mt-24 border-line text-smoke mx-auto max-w-6xl border-t px-4 py-8 text-sm sm:px-6">
        <p>{t('footer.privacy')}</p>
        <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
          <a className="link" href="https://github.com/arielik/my-guitar-learning-curve">{t('footer.code')}</a>
          <a className="link" href="https://github.com/arielik/guitar-rock-gods">{t('footer.game')}</a>
        </p>
      </footer>
    </>
  );
}
