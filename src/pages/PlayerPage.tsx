import { useRef, useState, type ChangeEvent } from 'react';
import { Icon } from '../components/Icon';
import { ScorePlayer } from '../components/ScorePlayer';
import { VideoForm, VideoPanel, type Video } from '../components/VideoPanel';
import { useI18n } from '../i18n';
import { lessons } from '../lib/curriculum';
import { download, toAscii, toMidi } from '../lib/export';
import { useRoute } from '../lib/router';
import type { Score } from '../lib/score';
import { scores } from '../lib/scores';
import { load, save } from '../lib/store';
import { brokenRules, readScore, type ImportResult } from '../lib/validateScore';

const KEY = 'guitar.imported';
const KEEP = 12;

function savedScores(): Score[] {
  const saved = load<unknown>(KEY, []);
  if (!Array.isArray(saved)) return [];
  // They were checked when they came in. This only guards against a damaged store.
  return (saved as Score[]).filter((score) => {
    try {
      return typeof score.metadata.title.en === 'string' && brokenRules(score).length === 0;
    } catch {
      return false;
    }
  });
}

export function PlayerPage() {
  const { t, loc, lang } = useI18n();
  const asked = useRoute().query.get('score');
  const [mine, setMine] = useState(savedScores);
  const [chosen, setChosen] = useState(asked && scores[asked] ? `course:${asked}` : 'course:ode-to-joy');
  const [videos, setVideos] = useState<Record<string, Video | null>>({});
  const [problem, setProblem] = useState<Extract<ImportResult, { ok: false }> | null>(null);
  const [notKept, setNotKept] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const [from, id] = [chosen.slice(0, chosen.indexOf(':')), chosen.slice(chosen.indexOf(':') + 1)];
  const score = (from === 'mine' ? mine.find((item) => item.id === id) : scores[id]) ?? scores['ode-to-joy'];
  const video = chosen in videos ? videos[chosen] : (score.youtube ?? null);
  const setVideo = (next: Video | null) => setVideos((before) => ({ ...before, [chosen]: next }));

  const keep = (next: Score[]) => {
    setMine(next);
    setNotKept(!save(KEY, next));
  };
  const open = async (file: File | undefined) => {
    if (!file) return;
    const result = await readScore(await file.text());
    if (!result.ok) {
      setProblem(result);
      return;
    }
    setProblem(null);
    keep([result.score, ...mine.filter((item) => item.id !== result.score.id)].slice(0, KEEP));
    setVideos((before) => Object.fromEntries(Object.entries(before).filter(([key]) => key !== `mine:${result.score.id}`)));
    setChosen(`mine:${result.score.id}`);
  };

  const exported = (): Score => {
    const { youtube: _, ...rest } = score;
    return video ? { ...rest, youtube: video } : rest;
  };

  return (
    <div className="pt-10" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
      event.preventDefault();
      void open(event.dataTransfer.files[0]);
    }}>
      <h1 className="plate text-4xl sm:text-5xl">{t('studio.title')}</h1>
      <p className="text-ash mt-3 max-w-2xl">{t('studio.help')}</p>

      <div className="mt-6 flex flex-wrap items-end gap-3">
        <label className="min-w-0 grow sm:max-w-md">
          <span className="mb-1 block font-medium">{t('studio.choose')}</span>
          <select value={chosen} onChange={(event) => { setChosen(event.target.value); setProblem(null); }} className="border-line bg-cab-2 min-h-11 w-full rounded-lg border px-3 font-semibold">
            {mine.length > 0 && <optgroup label={t('studio.mine')}>{mine.map((item) => <option key={item.id} value={`mine:${item.id}`}>{loc(item.metadata.title)}</option>)}</optgroup>}
            <optgroup label={t('studio.course')}>{lessons.filter((lesson) => lesson.score).map((lesson) => <option key={lesson.score} value={`course:${lesson.score}`}>{loc(scores[lesson.score!].metadata.title)}</option>)}</optgroup>
          </select>
        </label>
        <button type="button" className="btn-soft" onClick={() => picker.current?.click()}><Icon name="file" /> {t('studio.import')}</button>
        <input ref={picker} type="file" accept=".json,application/json" className="hidden" aria-label={t('studio.import')} onChange={(event: ChangeEvent<HTMLInputElement>) => {
          void open(event.target.files?.[0]);
          event.target.value = '';
        }} />
        {from === 'mine' && <button type="button" className="link min-h-11" onClick={() => { keep(mine.filter((item) => item.id !== id)); setChosen('course:ode-to-joy'); }}>{t('studio.forget')}</button>}
      </div>
      {problem && (
        <div role="alert" className="border-bad mt-4 rounded-xl border p-4">
          <p className="font-semibold">{t(`studio.problems.${problem.reason}`)}</p>
          {problem.detail && <p className="text-ash mt-1 font-mono text-sm break-words">{problem.detail}</p>}
        </div>
      )}
      {notKept && <p role="status" className="text-ash mt-3">{t('studio.notKept')}</p>}
      {score.metadata.description && <p className="text-ash mt-5 max-w-2xl">{loc(score.metadata.description)}</p>}
      {score.metadata.source === 'transcription' && <p className="mt-2 max-w-2xl">{t('studio.draft')}</p>}

      <div className="mt-6">
        <ScorePlayer key={chosen} score={score} above={video ? (transport) => <VideoPanel key={video.videoId} transport={transport} video={video} onChange={setVideo} /> : undefined} />
      </div>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2">
        <section className="panel p-5" aria-labelledby="save">
          <h2 id="save" className="plate text-xl">{t('studio.save')}</h2>
          <p className="text-ash mt-2">{t('studio.saveHelp')}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn-soft" onClick={() => download(`${score.id}.json`, `${JSON.stringify(exported(), null, 2)}\n`, 'application/json')}><Icon name="save" /> {t('studio.json')}</button>
            <button type="button" className="btn-soft" onClick={() => download(`${score.id}.txt`, toAscii(score, lang), 'text/plain;charset=utf-8')}><Icon name="save" /> {t('studio.text')}</button>
            <button type="button" className="btn-soft" onClick={() => download(`${score.id}.mid`, toMidi(score), 'audio/midi')}><Icon name="save" /> MIDI</button>
          </div>
        </section>
        <section className="panel p-5" aria-labelledby="video-title">
          <h2 id="video-title" className="plate text-xl">{t('video.title')}</h2>
          <p className="text-ash mt-2 mb-4">{t('video.help')}</p>
          <VideoForm key={chosen} onVideo={setVideo} />
        </section>
      </div>
    </div>
  );
}
