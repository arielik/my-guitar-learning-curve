import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import type { Transport } from '../lib/transport';
import { loadYouTube, videoClock, videoIdOf, type YouTubePlayer } from '../lib/youtube';

export interface Video {
  videoId: string;
  offset: number;
}

/** A YouTube video that leads, and a tab that follows it. */
export function VideoPanel({ transport, video, onChange }: { transport: Transport; video: Video; onChange: (video: Video | null) => void }) {
  const { t } = useI18n();
  const holder = useRef<HTMLDivElement>(null);
  const player = useRef<YouTubePlayer | null>(null);
  const offset = useRef(video.offset);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const { videoId } = video;
  useEffect(() => {
    offset.current = video.offset;
  }, [video.offset]);

  useEffect(() => {
    let gone = false;
    let made: YouTubePlayer | null = null;
    // YouTube replaces the element it is given, so give it one React does not know about.
    const spot = document.createElement('div');
    holder.current!.replaceChildren(spot);
    loadYouTube().then(
      (api) => {
        if (gone) return;
        made = new api.Player(spot, {
          videoId, host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0 },
          events: {
            onReady: () => {
              if (gone || !made) return;
              player.current = made;
              transport.follow(videoClock(made, () => offset.current));
              setState('ready');
            },
            onStateChange: ({ data }) => {
              if (data === 1) transport.reportExternal(true);
              else if (data === 0 || data === 2) transport.reportExternal(false);
            },
            onError: () => setState('failed'),
          },
        });
      },
      () => !gone && setState('failed'),
    );
    return () => {
      gone = true;
      player.current = null;
      transport.follow(null);
      made?.destroy();
    };
  }, [videoId, transport]);

  const move = (seconds: number) => onChange({ ...video, offset: Math.max(0, Math.round(seconds * 100) / 100) });
  return (
    <div className="border-line border-b">
      <div ref={holder} className="mx-auto aspect-video w-full max-w-3xl bg-black [&>iframe]:size-full" />
      <div className="space-y-3 p-3 sm:p-4">
        {state === 'failed' ? <p role="alert" className="text-bad">{t('video.failed')}</p> : <p className="text-ash">{t('video.align')}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-main" disabled={state !== 'ready'} onClick={() => move(player.current!.getCurrentTime())}>{t('video.here')}</button>
          <button type="button" className="btn-soft" onClick={() => move(video.offset - 0.05)}>{t('video.earlier')}</button>
          <button type="button" className="btn-soft" onClick={() => move(video.offset + 0.05)}>{t('video.later')}</button>
          <output className="text-ash font-mono text-sm">{video.offset.toFixed(2)} s</output>
          <button type="button" className="link ml-auto min-h-11" onClick={() => onChange(null)}>{t('video.remove')}</button>
        </div>
      </div>
    </div>
  );
}

export function VideoForm({ onVideo }: { onVideo: (video: Video) => void }) {
  const { t } = useI18n();
  const [address, setAddress] = useState('');
  const [wrong, setWrong] = useState(false);
  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      const videoId = videoIdOf(address);
      setWrong(!videoId);
      if (videoId) onVideo({ videoId, offset: 0 });
    }}>
      <label className="block font-medium" htmlFor="video">{t('video.label')}</label>
      <div className="mt-2 flex gap-2">
        <input id="video" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="https://youtu.be/…" inputMode="url" autoComplete="off" aria-invalid={wrong}
          className="border-line bg-stage min-h-11 min-w-0 grow rounded-lg border px-3" />
        <button type="submit" className="btn-soft">{t('video.add')}</button>
      </div>
      {wrong && <p role="alert" className="text-bad mt-2">{t('video.wrong')}</p>}
    </form>
  );
}
