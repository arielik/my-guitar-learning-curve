import { describe, expect, it } from 'vitest';
import { detectPitch, level } from '../src/lib/audio/pitch';
import { renderString } from '../src/lib/audio/string';
import { midiFromHz } from '../src/lib/score';

const RATE = 48000;
const cents = (hz: number, midi: number) => (midiFromHz(hz) - midi) * 100;

describe('string sound', () => {
  it.each([40, 45, 50, 52, 55, 59, 64, 69, 76, 86])('plays MIDI %i in tune', (midi) => {
    const sound = renderString(midi, RATE, 1);
    const pitch = detectPitch(sound.slice(9600, 9600 + 4096), RATE);
    expect(pitch).not.toBeNull();
    expect(Math.abs(cents(pitch!.hz, midi))).toBeLessThan(3);
  });

  it('dies away faster when muted, and faster still when dead', () => {
    const at = (damping: 'open' | 'palm' | 'dead') => {
      const sound = renderString(40, RATE, 1, { damping });
      return level(sound.slice(14400, 16800)) / level(sound.slice(480, 2880));
    };
    expect(at('palm')).toBeLessThan(at('open') / 3);
    expect(at('dead')).toBeLessThan(at('palm') / 3);
  });
});

describe('pitch detection', () => {
  it('says nothing about noise or silence', () => {
    expect(detectPitch(new Float32Array(4096), RATE)).toBeNull();
    let seed = 1;
    const hiss = Float32Array.from({ length: 4096 }, () => (seed = (seed * 16807) % 2147483647) / 1073741824 - 1);
    expect(detectPitch(hiss, RATE)).toBeNull();
  });
});
