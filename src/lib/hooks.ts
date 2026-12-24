import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

/** Runs on every screen frame while mounted. */
export function useFrame(callback: (seconds: number) => void): void {
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });
  useEffect(() => {
    let last = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      latest.current(Math.min(0.1, (now - last) / 1000));
      last = now;
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, []);
}

/** The width of an element, so drawings use real pixels and text keeps its size on a phone. */
export function useWidth<T extends HTMLElement>(fallback = 640): [(node: T | null) => void, number] {
  const [width, setWidth] = useState(fallback);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((node: T | null) => {
    observer.current?.disconnect();
    if (!node) return;
    setWidth(node.clientWidth || fallback);
    observer.current = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.current.observe(node);
  }, [fallback]);
  return [ref, width];
}

const quiet = typeof window === 'undefined' ? null : window.matchMedia('(prefers-reduced-motion: reduce)');
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (listener) => {
      quiet?.addEventListener('change', listener);
      return () => quiet?.removeEventListener('change', listener);
    },
    () => quiet?.matches ?? false,
  );
}
