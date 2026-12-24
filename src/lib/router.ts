import { useSyncExternalStore } from 'react';

const subscribe = (listener: () => void) => {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
};

/** `#/lesson/spider?x=1` gives { parts: ['lesson', 'spider'], query }. */
export function parseHash(hash: string): { parts: string[]; query: URLSearchParams } {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  let parts = path.split('/').filter(Boolean);
  try {
    parts = parts.map(decodeURIComponent);
  } catch {
    parts = ['not-found'];
  }
  return { parts, query: new URLSearchParams(query) };
}

export function useRoute() {
  return parseHash(useSyncExternalStore(subscribe, () => window.location.hash));
}
