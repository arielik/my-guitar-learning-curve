import type { ExternalClock } from './transport';

/** Accepts the usual shapes of a YouTube address, or a bare id. */
export function videoIdOf(input: string): string | null {
  const text = input.trim();
  if (/^[\w-]{11}$/.test(text)) return text;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  const id = host === 'youtu.be' ? url.pathname.slice(1)
    : host === 'youtube.com' || host === 'youtube-nocookie.com' ? (url.searchParams.get('v') ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1])
    : null;
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

export interface YouTubePlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getPlayerState(): number;
  getPlaybackRate(): number;
  setPlaybackRate(rate: number): void;
  getAvailablePlaybackRates(): number[];
  destroy(): void;
}

interface YouTubeApi {
  Player: new (element: HTMLElement, options: {
    videoId: string;
    host: string;
    width: string;
    height: string;
    playerVars: Record<string, string | number>;
    events: { onReady: () => void; onStateChange: (event: { data: number }) => void; onError: () => void };
  }) => YouTubePlayer;
}

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let api: Promise<YouTubeApi> | null = null;

/** YouTube's own script, loaded only when someone asks for a video. */
export function loadYouTube(): Promise<YouTubeApi> {
  api ??= new Promise((resolve, reject) => {
    if (window.YT?.Player) {
      resolve(window.YT);
      return;
    }
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.addEventListener('error', () => {
      api = null;
      reject(new Error('YouTube did not load'));
    });
    document.head.append(script);
  });
  return api;
}

/** Turns a video into the clock of a score: videoTime = scoreTime + offset. */
export function videoClock(player: YouTubePlayer, offset: () => number, now: () => number = () => performance.now() / 1000): ExternalClock {
  // The video reports its time in jumps. Between reports, carry on at its own speed.
  let reported = -1;
  let at = 0;
  const videoTime = () => {
    const time = player.getCurrentTime();
    if (time !== reported) {
      reported = time;
      at = now();
    }
    return player.getPlayerState() === 1 ? time + Math.min(0.5, now() - at) * player.getPlaybackRate() : time;
  };
  return {
    time: () => videoTime() - offset(),
    play: () => player.playVideo(),
    pause: () => player.pauseVideo(),
    seek: (time) => player.seekTo(Math.max(0, time + offset()), true),
    setSpeed(speed) {
      const rates = player.getAvailablePlaybackRates();
      player.setPlaybackRate(rates.reduce((best, rate) => (Math.abs(rate - speed) < Math.abs(best - speed) ? rate : best), 1));
    },
  };
}
