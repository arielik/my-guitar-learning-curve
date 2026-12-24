import type { ReactNode } from 'react';

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const SHAPES = {
  pick: <path fill="currentColor" d="M12 21C7.500 16.500 4 12 4 7.800 4 5 7.500 3.500 12 3.500S20 5 20 7.800C20 12 16.500 16.500 12 21Z" />,
  menu: <path {...line} d="M4 7h16M4 12h16M4 17h16" />,
  knob: <g {...line}><circle cx="12" cy="12" r="6.500" /><path d="M12 12 15 7.500M4 19.500l1.500-1.500M20 19.500 18.500 18M12 2.500v1M3 9.500l1 .4M21 9.500l-1 .4" /></g>,
  check: <path {...line} strokeWidth={3} d="m5 12.500 4.500 4.500L19 7.500" />,
  play: <path fill="currentColor" d="M7 4.500v15l12.500-7.500z" />,
  pause: <path fill="currentColor" d="M6.500 4.500h4v15h-4zM13.500 4.500h4v15h-4z" />,
  stop: <path fill="currentColor" d="M6 6h12v12H6z" />,
  restart: <path fill="currentColor" d="M5 5h3v14H5zM20 5v14L9 12z" />,
  next: <path {...line} d="M5 12h14M13 6l6 6-6 6" />,
  back: <path {...line} d="M19 12H5M11 6l-6 6 6 6" />,
  loop: <path {...line} d="M17 3l3 3-3 3M20 6H8a4 4 0 0 0-4 4v1M7 21l-3-3 3-3M4 18h12a4 4 0 0 0 4-4v-1" />,
  metronome: <path {...line} d="M8.500 3h7L19 21H5zM12 15l6-9M7 15h10" />,
  mic: <path {...line} d="M12 15a3.500 3.500 0 0 0 3.500-3.500v-5a3.500 3.500 0 0 0-7 0v5A3.500 3.500 0 0 0 12 15ZM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3.500" />,
  sound: <path {...line} d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" />,
  file: <path {...line} d="M12 3v12M7 8l5-5 5 5M4 15v5h16v-5" />,
  save: <path {...line} d="M12 3v12M7 10l5 5 5-5M4 15v5h16v-5" />,
  cross: <path {...line} strokeWidth={3} d="m6 6 12 12M18 6 6 18" />,
  warn: <path {...line} d="M12 3.500 22 20.500H2zM12 10v5M12 17.800v.2" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof SHAPES;

/** Decorative. The control that holds it carries the name. */
export function Icon({ name, className = 'size-5' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 ${className}`}>
      {SHAPES[name]}
    </svg>
  );
}
