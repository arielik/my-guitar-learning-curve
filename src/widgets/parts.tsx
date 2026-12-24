import type { ReactNode } from 'react';

export function Toy({ children, label }: { children: ReactNode; label?: string }) {
  return <div className="panel min-w-0 p-4 sm:p-5" role="group" aria-label={label}>{children}</div>;
}

export function Choices<T extends string | number>({ options, value, onChange, label, name }: {
  options: readonly T[];
  value: T | null;
  onChange: (value: T) => void;
  label: string;
  name: (option: T) => ReactNode;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button key={option} type="button" className="btn-soft text-[0.95rem]" aria-pressed={option === value} onClick={() => onChange(option)}>
          {name(option)}
        </button>
      ))}
    </div>
  );
}

/** What the toy says about the last thing you did. Read aloud by screen readers. */
export function Says({ title, children }: { title?: ReactNode; children?: ReactNode }) {
  return (
    <div aria-live="polite" className="mt-4 min-h-20">
      {title && <p className="plate text-accent text-xl">{title}</p>}
      {children && <div className="text-ash mt-1">{children}</div>}
    </div>
  );
}

export function Slider({ label, value, min, max, step, onChange, text, ends }: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  text?: string;
  ends?: [string, string];
}) {
  return (
    <label className="mt-4 block">
      <span className="font-medium">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={text} onChange={(event) => onChange(Number(event.target.value))} className="accent-accent mt-1 h-11 w-full" />
      {ends && <span className="text-smoke flex justify-between text-sm"><span>{ends[0]}</span><span>{ends[1]}</span></span>}
    </label>
  );
}
