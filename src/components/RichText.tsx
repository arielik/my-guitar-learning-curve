import { useEffect, useId, useRef, useState } from 'react';
import termsEn from '../i18n/terms/en.json';
import termsEs from '../i18n/terms/es.json';
import { terms, useI18n } from '../i18n';
import type { Lang } from '../lib/settings';

const MEANINGS: Record<Lang, Record<string, string>> = { en: termsEn, es: termsEs };
export const meaningOf = (lang: Lang, id: string) => MEANINGS[lang][id];

/** A word that explains itself when tapped. */
function Term({ id, children }: { id: string; children?: string }) {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const box = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const label = useId();
  const term = terms.find((item) => item.id === id);

  useEffect(() => {
    if (!open) return;
    const rect = bubble.current!.getBoundingClientRect();
    const over = rect.right - (document.documentElement.clientWidth - 12);
    setShift((before) => before - Math.max(0, over) + Math.max(0, 12 - rect.left));
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  return (
    <span ref={box} className="relative inline-block">
      <button type="button" aria-expanded={open} aria-controls={label} onClick={() => { setShift(0); setOpen(!open); }} className="decoration-accent font-semibold underline decoration-dotted decoration-2 underline-offset-4">
        {children ?? term?.[lang]}
      </button>
      <span id={label} role="status">
        {open && (
          <span ref={bubble} className="border-accent bg-cab-2 text-bone absolute top-full left-0 z-20 mt-2 block w-72 max-w-[calc(100vw-1.5rem)] rounded-xl border p-3 text-left text-[0.95rem] leading-snug font-normal shadow-2xl" style={{ transform: `translateX(${shift}px)` }}>
            {meaningOf(lang, id)}
          </span>
        )}
      </span>
    </span>
  );
}

/** Paragraphs, **strong** words and [[term|words]]. Everything else is plain text, never HTML. */
export function RichText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={className}>
      {text.split('\n\n').map((paragraph, i) => <p key={i} className={i ? 'mt-3' : undefined}><Inline text={paragraph} /></p>)}
    </div>
  );
}

function Inline({ text }: { text: string }) {
  return text.split(/(\*\*.+?\*\*|\[\[.+?\]\](?!\*))/g).map((piece, i) => {
    if (piece.startsWith('**')) return <strong key={i} className="text-bone font-bold"><Inline text={piece.slice(2, -2)} /></strong>;
    if (!piece.startsWith('[[')) return piece;
    const [id, words] = piece.slice(2, -2).split('|');
    return <Term key={i} id={id}>{words}</Term>;
  });
}
