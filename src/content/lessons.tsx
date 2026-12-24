import type { ReactNode } from 'react';
import textsEn from '../i18n/lessons/en.json';
import textsEs from '../i18n/lessons/es.json';
import { audition } from '../lib/audio/engine';
import type { NeckView } from '../lib/neck';
import type { Lang } from '../lib/settings';
import { Anatomy } from '../widgets/Anatomy';
import { BeatGrid } from '../widgets/BeatGrid';
import { Connections, FingerNumbers, PickGrip, Posture, SignalPath } from '../widgets/Drawings';
import { GuitarPicker } from '../widgets/GuitarPicker';
import { ChordLab, FretPress, NoteExplorer, PalmSlide, PowerChords, ScaleBox, TabDecoder, TapNeck, TechniqueLab } from '../widgets/NeckToys';
import { PegTrainer, SoundCheck, Tuner } from '../widgets/Tuner';
import type { PartId } from './guitars';

/** Each lesson's widgets and right answers. The words are in src/i18n/lessons, under the same ids. */
export type Question =
  | { kind: 'neck'; view: NeckView; accept: [string: number, fret: number][] }
  | { kind: 'part'; accept: PartId }
  | { kind: 'choice'; options: ('a' | 'b' | 'c')[]; accept: 'a' | 'b' | 'c'; play?: () => void };

export interface LessonContent {
  steps: { id: 's1' | 's2' | 's3' | 's4'; widget?: ReactNode }[];
  quiz: [Question, Question];
}

export interface LessonTexts {
  steps: Record<string, { title: string; text: string; tip?: string; checks?: Record<string, string> }>;
  practice?: string;
  quiz: Record<'q1' | 'q2', { ask: string; yes: string; no: string; a?: string; b?: string; c?: string }>;
}

const TEXTS: Record<Lang, Record<string, LessonTexts>> = { en: textsEn, es: textsEs };
export const lessonTexts = (lang: Lang, id: string) => TEXTS[lang][id];

const FIRST: NeckView = { from: 0, to: 5 };
const FIFTH: NeckView = { from: 4, to: 9 };
const abc = (accept: 'a' | 'b' | 'c', options: ('a' | 'b' | 'c')[] = ['a', 'b', 'c']): Question => ({ kind: 'choice', options, accept });
const neck = (string: number, fret: number, view = FIRST): Question => ({ kind: 'neck', view, accept: [[string, fret]] });

export const lessonContent: Record<string, LessonContent> = {
  'meet-the-guitar': {
    steps: [{ id: 's1', widget: <GuitarPicker /> }, { id: 's2', widget: <Anatomy /> }, { id: 's3', widget: <TapNeck view={FIRST} frets={[0]} /> }],
    quiz: [{ kind: 'part', accept: 'bridge' }, { kind: 'neck', view: FIRST, accept: [0, 1, 2, 3, 4, 5].map((fret) => [6, fret]) }],
  },
  'sit-hold-pick': {
    steps: [{ id: 's1', widget: <Posture /> }, { id: 's2', widget: <PickGrip /> }, { id: 's3', widget: <FingerNumbers /> }, { id: 's4' }],
    quiz: [abc('a'), abc('b')],
  },
  'get-a-sound': {
    steps: [{ id: 's1', widget: <SignalPath /> }, { id: 's2', widget: <Connections /> }, { id: 's3', widget: <SoundCheck /> }, { id: 's4' }],
    quiz: [{ kind: 'part', accept: 'volume' }, abc('b')],
  },
  'tune-up': {
    steps: [{ id: 's1', widget: <PegTrainer /> }, { id: 's2', widget: <Tuner /> }, { id: 's3' }],
    quiz: [abc('a'), neck(5, 0)],
  },
  'open-strings': {
    steps: [{ id: 's1', widget: <TapNeck view={FIRST} frets={[0]} /> }, { id: 's2' }],
    quiz: [neck(4, 0), neck(2, 0)],
  },
  'read-a-tab': {
    steps: [{ id: 's1', widget: <TabDecoder /> }, { id: 's2' }],
    quiz: [neck(5, 3), neck(1, 0)],
  },
  'count-and-rest': {
    steps: [{ id: 's1', widget: <BeatGrid patterns={['quarter', 'half', 'whole']} /> }, { id: 's2', widget: <BeatGrid patterns={['eighth', 'quarter', 'rock']} /> }, { id: 's3' }],
    quiz: [abc('b'), abc('b')],
  },
  'first-frets': {
    steps: [{ id: 's1', widget: <FretPress /> }, { id: 's2', widget: <FingerNumbers /> }, { id: 's3', widget: <TapNeck view={FIRST} /> }],
    quiz: [neck(1, 3), neck(1, 1)],
  },
  'ode-to-joy': {
    steps: [{ id: 's1', widget: <TapNeck view={FIRST} /> }, { id: 's2' }],
    quiz: [neck(1, 0), neck(2, 1)],
  },
  'alternate-picking': {
    steps: [{ id: 's1', widget: <BeatGrid patterns={['eighth', 'quarter']} /> }, { id: 's2' }],
    quiz: [abc('b'), abc('b')],
  },
  spider: {
    steps: [{ id: 's1', widget: <TapNeck view={FIFTH} /> }, { id: 's2' }],
    quiz: [neck(6, 7, FIFTH), neck(5, 8, FIFTH)],
  },
  'open-power-chords': {
    steps: [{ id: 's1', widget: <ChordLab names={['E5', 'A5', 'D5']} /> }, { id: 's2' }],
    quiz: [neck(5, 2), neck(4, 2)],
  },
  'movable-power-chords': {
    steps: [{ id: 's1', widget: <NoteExplorer /> }, { id: 's2', widget: <PowerChords /> }, { id: 's3' }],
    quiz: [neck(6, 5, { from: 0, to: 7 }), neck(5, 3, { from: 0, to: 7 })],
  },
  'palm-mute': {
    steps: [{ id: 's1', widget: <PalmSlide /> }, { id: 's2', widget: <BeatGrid patterns={['eighth', 'quarter']} muted /> }],
    quiz: [
      { kind: 'choice', options: ['a', 'b'], accept: 'b', play: () => void audition([40, 40, 40], { strum: 0.35, duration: 0.4, damping: 'palm', tone: 'drive' }) },
      abc('a'),
    ],
  },
  'first-rock-riff': {
    steps: [{ id: 's1', widget: <BeatGrid patterns={['rock', 'eighth']} muted /> }, { id: 's2', widget: <PowerChords /> }, { id: 's3' }],
    quiz: [neck(6, 3, { from: 0, to: 7 }), neck(6, 5, { from: 0, to: 7 })],
  },
  'e-minor': {
    steps: [{ id: 's1', widget: <ChordLab names={['Em']} /> }, { id: 's2' }],
    quiz: [neck(5, 2), neck(4, 2)],
  },
  'four-chords': {
    steps: [{ id: 's1', widget: <ChordLab names={['Em', 'G', 'D', 'C']} /> }, { id: 's2' }, { id: 's3' }],
    quiz: [neck(5, 3), neck(4, 0)],
  },
  'minor-pentatonic': {
    steps: [{ id: 's1', widget: <ScaleBox /> }, { id: 's2' }],
    quiz: [neck(6, 5, FIFTH), neck(6, 8, FIFTH)],
  },
  'starter-lick': {
    steps: [{ id: 's1', widget: <TechniqueLab /> }, { id: 's2' }],
    quiz: [abc('a'), neck(4, 7, FIFTH)],
  },
  'metal-gallop': {
    steps: [{ id: 's1', widget: <BeatGrid patterns={['gallop', 'eighth']} cells={16} muted /> }, { id: 's2' }],
    quiz: [abc('b'), abc('b')],
  },
  'first-stage-song': {
    steps: [{ id: 's1' }, { id: 's2' }],
    quiz: [neck(6, 3), neck(3, 5, FIFTH)],
  },
};
