import { useCallback, useEffect, useRef, useState } from 'react';
import { detectPitch, level, type Pitch } from './audio/pitch';

export type MicState = 'off' | 'asking' | 'on' | 'denied' | 'missing';

export interface Heard {
  pitch: Pitch | null;
  level: number;
}

/** Listens through the microphone. Nothing is recorded, and nothing leaves the page. */
export function useMic(onHeard: (heard: Heard) => void): { state: MicState; start: () => void; stop: () => void } {
  const [state, setState] = useState<MicState>('off');
  const stopper = useRef<(() => void) | null>(null);
  const latest = useRef(onHeard);
  const asked = useRef(0);
  useEffect(() => {
    latest.current = onHeard;
  });

  const stop = useCallback(() => {
    asked.current++;
    stopper.current?.();
    stopper.current = null;
    setState('off');
  }, []);
  useEffect(() => () => {
    asked.current++;
    stopper.current?.();
  }, []);

  const start = useCallback(() => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setState('missing');
      return;
    }
    const mine = ++asked.current;
    setState('asking');
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'play-and-record';
    // Voice clean-up treats a ringing string as noise, so it has to be off.
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(
      async (stream) => {
        const ctx = new AudioContext();
        const end = () => {
          window.clearInterval(timer);
          for (const track of stream.getTracks()) track.stop();
          void ctx.close();
          if (session) session.type = 'playback';
        };
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 4096;
        ctx.createMediaStreamSource(stream).connect(analyser);
        const samples = new Float32Array(analyser.fftSize);
        const timer = window.setInterval(() => {
          analyser.getFloatTimeDomainData(samples);
          const loud = level(samples);
          latest.current({ level: loud, pitch: loud > 0.002 ? detectPitch(samples, ctx.sampleRate) : null });
        }, 60);
        if (mine !== asked.current) {
          end();
          return;
        }
        stopper.current = end;
        await ctx.resume();
        setState('on');
      },
      (error: DOMException) => {
        if (mine === asked.current) setState(error.name === 'NotFoundError' ? 'missing' : 'denied');
      },
    );
  }, []);

  return { state, start, stop };
}
