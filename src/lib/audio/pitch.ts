export interface Pitch {
  hz: number;
  /** 0 to 1. Above about 0.85 it is a clear note. */
  clarity: number;
}

/** Loudness, 0 to 1. */
export function level(samples: Float32Array): number {
  let sum = 0;
  for (const value of samples) sum += value * value;
  return Math.sqrt(sum / samples.length);
}

/** YIN (de Cheveigné and Kawahara, 2002). Needs about 50 ms of sound to find a low E. */
export function detectPitch(samples: Float32Array, sampleRate: number, minHz = 60, maxHz = 1400): Pitch | null {
  const longest = Math.min(Math.floor(sampleRate / minHz), Math.floor(samples.length / 2));
  const shortest = Math.max(2, Math.floor(sampleRate / maxHz));
  const window = samples.length - longest;
  const diff = new Float32Array(longest + 1);
  let running = 0;
  diff[0] = 1;
  for (let lag = 1; lag <= longest; lag++) {
    let sum = 0;
    for (let i = 0; i < window; i++) {
      const delta = samples[i] - samples[i + lag];
      sum += delta * delta;
    }
    running += sum;
    diff[lag] = running > 0 ? (sum * lag) / running : 1;
  }

  let best = -1;
  for (let lag = shortest; lag < longest; lag++) {
    if (diff[lag] < 0.15) {
      while (lag + 1 < longest && diff[lag + 1] < diff[lag]) lag++;
      best = lag;
      break;
    }
  }
  if (best < 0) return null;

  const a = diff[best - 1];
  const b = diff[best];
  const c = diff[best + 1];
  const bend = a + c - 2 * b;
  const shift = bend > 0 ? (a - c) / (2 * bend) : 0;
  return { hz: sampleRate / (best + shift), clarity: 1 - b };
}
