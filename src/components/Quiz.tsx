import { useState } from 'react';
import type { LessonTexts, Question } from '../content/lessons';
import { useI18n } from '../i18n';
import { audition } from '../lib/audio/engine';
import { midiOf } from '../lib/score';
import { Anatomy } from '../widgets/Anatomy';
import { Icon } from './Icon';
import { Neck, type Marker } from './Neck';

interface Props {
  questions: [Question, Question];
  texts: LessonTexts['quiz'];
  onPass: () => void;
}

/** Two questions, one after the other. A wrong answer explains and lets you try again. */
export function Quiz({ questions, texts, onPass }: Props) {
  const { t } = useI18n();
  const [right, setRight] = useState([false, false]);
  const answered = (index: number) => {
    const next = right.map((value, i) => value || i === index);
    setRight(next);
    if (next.every(Boolean) && !right.every(Boolean)) onPass();
  };
  return (
    <section aria-labelledby="quiz">
      <h2 id="quiz" className="plate text-2xl sm:text-3xl">{t('quiz.title')}</h2>
      <p className="text-ash mt-2">{t('quiz.help')}</p>
      <ol className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        {questions.map((question, i) => (
          <li key={i} className="panel min-w-0 p-4 sm:p-5">
            <Ask question={question} text={texts[i === 0 ? 'q1' : 'q2']} done={right[i]} onRight={() => answered(i)} />
          </li>
        ))}
      </ol>
    </section>
  );
}

function Ask({ question, text, done, onRight }: { question: Question; text: LessonTexts['quiz']['q1']; done: boolean; onRight: () => void }) {
  const { t, note } = useI18n();
  const [last, setLast] = useState<{ right: boolean; said?: string; key: string } | null>(null);
  const [marker, setMarker] = useState<Marker | null>(null);

  const answer = (right: boolean, key: string, said?: string) => {
    if (done) return;
    setLast({ right, said, key });
    if (right) onRight();
  };

  return (
    <div>
      <p className="mb-4 text-lg font-semibold">{text.ask}</p>
      {question.kind === 'neck' && (
        <Neck view={question.view} label={text.ask} markers={marker ? [marker] : []}
          onTap={(string, fret) => {
            void audition(midiOf(string, fret));
            if (done) return;
            const right = question.accept.some(([s, f]) => s === string && f === fret);
            setMarker({ string, fret, kind: right ? 'good' : 'bad', label: right ? '✓' : '×' });
            answer(right, `${string}-${fret}`, t('quiz.tapped', { string, fret, note: note(midiOf(string, fret)) }));
          }} />
      )}
      {question.kind === 'part' && <Anatomy onPick={(part) => answer(part === question.accept, part, t('quiz.part', { part: t(`anatomy.${part}.name`) }))} />}
      {question.kind === 'choice' && (
        <div className="grid gap-2">
          {question.play && <button type="button" className="btn-main mb-2 justify-self-start" onClick={question.play}><Icon name="sound" /> {t('quiz.listen')}</button>}
          {question.options.map((option) => {
            const chosen = last?.key === option;
            return (
              <button key={option} type="button" onClick={() => answer(option === question.accept, option)}
                className={`btn-soft justify-start text-left ${chosen ? (last.right ? 'border-good text-good' : 'border-bad text-bad') : ''}`}>
                {chosen && <Icon name={last.right ? 'check' : 'cross'} />}
                {text[option]}
              </button>
            );
          })}
        </div>
      )}
      <div className="mt-4 min-h-14" aria-live="polite">
        {last && (last.right
          ? <p className="text-good flex gap-2 font-semibold"><Icon name="check" className="mt-0.5 size-5" /> <span>{text.yes}</span></p>
          : <p>{last.said && <span className="text-ash">{last.said} </span>}<strong>{text.no}</strong></p>)}
      </div>
    </div>
  );
}
