import { useState } from 'react';
import { load, save } from '../lib/store';

/** Things to do with the real guitar. Ticks are remembered. */
export function Checks({ id, items }: { id: string; items: Record<string, string> }) {
  const key = `guitar.checks.${id}`;
  const [ticked, setTicked] = useState<string[]>(() => {
    const saved = load<unknown>(key, []);
    return Array.isArray(saved) ? (saved as string[]) : [];
  });
  return (
    <ul className="panel divide-line divide-y">
      {Object.entries(items).map(([name, text]) => (
        <li key={name}>
          <label className="flex cursor-pointer items-start gap-4 p-4">
            <input type="checkbox" checked={ticked.includes(name)} className="accent-accent mt-0.5 size-6 shrink-0"
              onChange={(event) => {
                const next = event.target.checked ? [...ticked, name] : ticked.filter((item) => item !== name);
                setTicked(next);
                save(key, next);
              }} />
            <span className={ticked.includes(name) ? 'text-ash' : ''}>{text}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}
