import { createStore, load, save, useStore } from './store';

export interface Progress {
  done: string[];
  last: string | null;
}

const KEY = 'guitar.progress';

function initial(): Progress {
  const saved = load<Partial<Progress>>(KEY, {}) ?? {};
  return {
    done: Array.isArray(saved.done) ? saved.done.filter((id) => typeof id === 'string') : [],
    last: typeof saved.last === 'string' ? saved.last : null,
  };
}

export const progress = createStore<Progress>(initial(), (value) => save(KEY, value));
export const useProgress = () => useStore(progress);

export function setDone(id: string, done: boolean): void {
  const rest = progress.get().done.filter((x) => x !== id);
  progress.set({ done: done ? [...rest, id] : rest });
}
