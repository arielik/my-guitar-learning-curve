import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { Neck, type Marker } from '../components/Neck';
import { ScorePlayer } from '../components/ScorePlayer';
import { useI18n } from '../i18n';
import { audition, phrase } from '../lib/audio/engine';
import type { NeckView } from '../lib/neck';
import { letterOf, midiOf, STANDARD_TUNING, STRINGS, type Note, type Score, type Technique } from '../lib/score';
import { useSettings } from '../lib/settings';
import { Choices, Says, Slider, Toy } from './parts';

/** Rings a string on the drawing for as long as a played note is loud. */
function useRing() {
  const [ring, setRing] = useState<{ string: number; fret: number; key: number }[]>([]);
  return [ring, (spots: { string: number; fret: number }[]) => setRing((before) => spots.map((spot, i) => ({ ...spot, key: (before[0]?.key ?? 0) + 10 + i })))] as const;
}

/** Tap anywhere and hear it. */
export function TapNeck({ view, frets, start }: { view: NeckView; frets?: number[]; start?: string }) {
  const { t, note } = useI18n();
  const [spot, setSpot] = useState<{ string: number; fret: number } | null>(null);
  const [ring, ringAt] = useRing();
  const midi = spot && midiOf(spot.string, spot.fret);
  return (
    <Toy label={t('tap.label')}>
      <Neck view={view} label={t('tap.label')} ringing={ring} markers={spot ? [spot] : []}
        onTap={(string, fret) => {
          if (frets && !frets.includes(fret)) return;
          setSpot({ string, fret });
          ringAt([{ string, fret }]);
          void audition(midiOf(string, fret));
        }} />
      <Says title={midi && note(midi)}>
        {spot ? <p>{spot.fret === 0 ? t('tap.open', { n: spot.string }) : t('tap.fretted', { n: spot.string, fret: spot.fret })} {spot.string === 6 ? t('tap.thickest') : spot.string === 1 ? t('tap.thinnest') : ''}</p> : <p>{start ?? t('tap.start')}</p>}
      </Says>
    </Toy>
  );
}

const TAB: { string: number; fret: number }[] = [
  { string: 6, fret: 0 }, { string: 6, fret: 3 }, { string: 5, fret: 0 }, { string: 5, fret: 2 }, { string: 4, fret: 2 }, { string: 3, fret: 0 }, { string: 2, fret: 1 }, { string: 1, fret: 3 },
];

/** Six lines and some numbers. Each number lights up its place on the neck. */
export function TabDecoder() {
  const { t, note } = useI18n();
  const { leftHanded } = useSettings();
  const [index, setIndex] = useState<number | null>(null);
  const [ring, ringAt] = useRing();
  const spot = index === null ? null : TAB[index];
  const play = (i: number) => {
    setIndex(i);
    ringAt([TAB[i]]);
    void audition(midiOf(TAB[i].string, TAB[i].fret));
  };
  return (
    <Toy label={t('decoder.label')}>
      <div className="grid" role="group" aria-label={t('decoder.tab')}>
        {STRINGS.map((string) => (
          <div key={string} className="grid h-9 items-center" style={{ gridTemplateColumns: `1.75rem repeat(${TAB.length}, 1fr)` }}>
            <span className={`font-mono text-sm font-semibold ${spot?.string === string ? 'text-accent' : 'text-ash'}`}>{letterOf(STANDARD_TUNING[string - 1])}</span>
            {TAB.map((item, i) => (
              <span key={i} className="relative grid h-full place-items-center">
                <span aria-hidden="true" className={`absolute inset-x-0 h-px ${spot?.string === string ? 'bg-accent' : 'bg-smoke'}`} />
                {item.string === string && (
                  <button type="button" onClick={() => play(i)} aria-pressed={index === i} aria-label={t('neck.spot', item)}
                    className="bg-cab aria-pressed:bg-accent aria-pressed:text-accent-ink border-line relative z-10 grid h-9 w-9 place-items-center rounded-full border font-mono font-bold">
                    {item.fret}
                  </button>
                )}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="mt-5"><Neck view={{ from: 0, to: 4 }} label={t('neck.live')} ringing={ring} markers={spot ? [spot] : []} /></div>
      <Says title={spot && note(midiOf(spot.string, spot.fret))}>
        {spot ? <p>{t(leftHanded ? 'decoder.readLeft' : 'decoder.read', { line: spot.string, fret: spot.fret })} {t(spot.fret === 0 ? 'decoder.zero' : 'decoder.press', { fret: spot.fret, n: spot.string })}</p> : <p>{t('decoder.start')}</p>}
      </Says>
    </Toy>
  );
}

/** Slide a finger between two frets and hear where a note is clean. */
export function FretPress() {
  const { t } = useI18n();
  const { leftHanded } = useSettings();
  const [place, setPlace] = useState(0.25);
  const zone = place > 0.95 ? 'over' : place > 0.66 ? 'clean' : place > 0.3 ? 'hard' : 'buzz';
  const play = (value = place) => {
    const where = value > 0.95 ? 'over' : value > 0.66 ? 'clean' : value > 0.3 ? 'hard' : 'buzz';
    if (where === 'clean') void audition(67, { duration: 2 });
    else if (where === 'hard') void audition(67, { duration: 0.8, knob: 0.5, gain: 0.8 });
    else if (where === 'over') void audition(67, { damping: 'palm', gain: 0.7 });
    else void audition([67, 67, 67, 67, 67, 67], { strum: 0.022, damping: 'dead', gain: 0.6, tone: 'drive' });
  };
  const x = 60 + place * 280;
  const color = zone === 'clean' ? 'var(--color-good)' : zone === 'hard' ? '#ffd166' : 'var(--color-bad)';
  return (
    <Toy label={t('press.label')}>
      <svg viewBox="0 0 400 150" className="block w-full" aria-hidden="true" style={leftHanded ? { transform: 'scaleX(-1)' } : undefined}>
        <rect y="92" width="400" height="58" fill="#2a1d19" />
        <rect x="244" y="88" width="82" height="8" fill="var(--color-good)" opacity="0.55" />
        {[60, 340].map((wire) => <path key={wire} d={`M${wire - 9} 92a9 9 0 0 1 18 0Z`} fill="#d6d5da" />)}
        <path d={`M0 ${60}L${Math.max(20, x - 60)} 72Q${x} ${zone === 'buzz' ? 90 : 95} ${Math.min(340, x + 20)} 84L340 83 400 78`} fill="none" stroke={color} strokeWidth="3.500" className={zone === 'clean' ? 'ringing' : ''} />
        <path d={`M${x - 26} 0C${x - 28} 40 ${x - 24} 82 ${x} 84 ${x + 24} 82 ${x + 28} 40 ${x + 26} 0Z`} fill="#6b5148" stroke="#0d0c0e" strokeWidth="2" />
        <path d={`M${x - 14} 34C${x - 15} 14 ${x + 15} 14 ${x + 14} 34 ${x + 12} 52 ${x - 12} 52 ${x - 14} 34Z`} fill="#b08d80" opacity="0.8" />
      </svg>
      <Slider label={t('press.slider')} min={0.05} max={1} step={0.01} value={place} onChange={setPlace} text={t(`press.${zone}.title`)} ends={leftHanded ? undefined : [t('press.far'), t('press.near')]} />
      <button type="button" className="btn-main mt-3" onClick={() => play()}><Icon name="sound" /> {t('press.play')}</button>
      <Says title={t(`press.${zone}.title`)}><p>{t(`press.${zone}.text`)}</p></Says>
    </Toy>
  );
}

/** One string, twelve frets: steps, half steps, and the note that comes back. */
export function NoteExplorer() {
  const { t, note } = useI18n();
  const [string, setString] = useState(6);
  const [fret, setFret] = useState(0);
  const [ring, ringAt] = useRing();
  const midi = midiOf(string, fret);
  const go = (nextFret: number, nextString = string) => {
    setFret(nextFret);
    setString(nextString);
    ringAt([{ string: nextString, fret: nextFret }]);
    void audition(midiOf(nextString, nextFret), { duration: 1.4 });
  };
  const letter = letterOf(midi);
  const before = letterOf(midi - 1);
  const twin = !letter.includes('♯') && !before.includes('♯');
  const naturals: Marker[] = Array.from({ length: 13 }, (_, i) => i).filter((i) => i !== fret && !letterOf(midiOf(string, i)).includes('♯')).map((i) => ({ string, fret: i, kind: 'soft', label: letterOf(midiOf(string, i)) }));
  return (
    <Toy label={t('notes.label')}>
      <Choices label={t('notes.string')} options={[6, 5]} value={string} onChange={(next) => go(fret, next)} name={(n) => t('notes.on', { n, name: note(STANDARD_TUNING[n - 1]) })} />
      <div className="mt-4">
        <Neck view={{ from: 0, to: 12 }} label={t('notes.label')} ringing={ring} markers={[...naturals, { string, fret, label: letter }]} onTap={(tapped, at) => go(at, tapped === 5 || tapped === 6 ? tapped : string)} />
      </div>
      <Slider label={t('notes.fret', { fret })} min={0} max={12} step={1} value={fret} onChange={go} text={`${t('notes.fret', { fret })}: ${note(midi)}`} />
      <Says title={note(midi)}>
        <p>{fret === 12 ? t('notes.twelve') : fret === 0 ? t('notes.zero') : twin ? t('notes.twin', { a: note(midi - 1), b: note(midi) }) : letter.includes('♯') ? t('notes.sharp', { a: note(midi - 1) }) : t('notes.step')}</p>
      </Says>
    </Toy>
  );
}

const CHORDS_TO_FIND = [
  { name: 'E5', string: 6, fret: 0 }, { name: 'G5', string: 6, fret: 3 }, { name: 'A5', string: 6, fret: 5 }, { name: 'C5', string: 5, fret: 3 },
];

/** Drag one shape along the neck; its name follows the note under the index finger. */
export function PowerChords() {
  const { t } = useI18n();
  const [string, setString] = useState(6);
  const [fret, setFret] = useState(3);
  const [ring, ringAt] = useRing();
  const go = (nextFret: number, nextString = string) => {
    const at = Math.min(10, nextFret);
    setFret(at);
    setString(nextString);
    const notes = [{ string: nextString, fret: at }, { string: nextString - 1, fret: at + 2 }];
    ringAt(notes);
    void audition(notes.map((spot) => midiOf(spot.string, spot.fret)), { duration: 1.6, tone: 'drive', gain: 0.8 });
  };
  const root = letterOf(midiOf(string, fret));
  return (
    <Toy label={t('power.label')}>
      <Choices label={t('power.goto')} options={CHORDS_TO_FIND.map((chord) => chord.name)} value={CHORDS_TO_FIND.find((chord) => chord.string === string && chord.fret === fret)?.name ?? null}
        onChange={(name) => {
          const chord = CHORDS_TO_FIND.find((item) => item.name === name)!;
          go(chord.fret, chord.string);
        }} name={(name) => name} />
      <div className="mt-4">
        <Neck view={{ from: 0, to: 12 }} label={t('power.label')} ringing={ring} onTap={(tapped, at) => go(at, tapped >= 5 ? tapped : string)}
          markers={[{ string, fret, finger: fret ? 1 : undefined, kind: fret ? 'now' : 'root' }, { string: string - 1, fret: fret + 2, finger: fret ? 3 : 1 }]} />
      </div>
      <Slider label={t('power.slide')} min={0} max={10} step={1} value={fret} onChange={go} text={`${root}5`} />
      <Says title={`${root}5`}>
        <p>{t('power.recipe', { root, n: string, fret })}</p>
        {fret === 0 && <p className="mt-1">{t('power.open')}</p>}
      </Says>
    </Toy>
  );
}

/** Where the edge of the palm rests decides between open, muted and dead. */
export function PalmSlide() {
  const { t } = useI18n();
  const { leftHanded } = useSettings();
  const [place, setPlace] = useState(0);
  const zone = place < 25 ? 'open' : place < 65 ? 'mute' : 'dead';
  const x = 322 - place * 1.7;
  return (
    <Toy label={t('palm.label')}>
      <svg viewBox="0 0 400 170" className="block w-full" aria-hidden="true" style={leftHanded ? { transform: 'scaleX(-1)' } : undefined}>
        <rect width="400" height="170" rx="10" fill="#1d1a21" />
        <rect x="120" y="22" width="34" height="126" rx="6" fill="#0c0b0d" stroke="#5d5763" />
        <rect x="292" y="16" width="34" height="138" rx="5" fill="#a9a8ad" />
        {[6, 5, 4, 3, 2, 1].map((string, i) => <line key={string} x1="0" x2="308" y1={35 + i * 20} y2={35 + i * 20} stroke={string > 3 ? '#b5a58a' : '#c4c4ca'} strokeWidth={0.8 + string * 0.55} />)}
        <path d={`M${x} 6C${x - 14} 40 ${x - 14} 120 ${x + 4} 166L${x + 110} 170V0H${x + 20}Z`} fill="#6b5148" opacity="0.93" stroke="#0d0c0e" strokeWidth="2" />
        <path d={`M${x - 1} 20C${x - 11} 56 ${x - 11} 112 ${x + 2} 152`} fill="none" stroke={zone === 'mute' ? 'var(--color-good)' : zone === 'open' ? '#8d8681' : 'var(--color-bad)'} strokeWidth="5" strokeLinecap="round" />
      </svg>
      <Slider label={t('palm.slider')} min={0} max={100} step={1} value={place} onChange={setPlace} text={t(`palm.${zone}.title`)} />
      <button type="button" className="btn-main mt-3" onClick={() => void audition([40, 40, 40, 40], { strum: 0.28, duration: zone === 'open' ? 1.2 : 0.4, damping: zone === 'open' ? 'open' : zone === 'mute' ? 'palm' : 'dead', tone: 'drive' })}>
        <Icon name="sound" /> {t('palm.play')}
      </button>
      <Says title={t(`palm.${zone}.title`)}><p>{t(`palm.${zone}.text`)}</p></Says>
    </Toy>
  );
}

type Shape = [string: number, fret: number, finger?: number][];
const SHAPES: Record<string, { shape: Shape; dead?: number }> = {
  E5: { shape: [[6, 0], [5, 2, 1]] },
  A5: { shape: [[5, 0], [4, 2, 1]] },
  D5: { shape: [[4, 0], [3, 2, 1]] },
  Em: { shape: [[6, 0], [5, 2, 2], [4, 2, 3], [3, 0], [2, 0], [1, 0]], dead: 3 },
  G: { shape: [[6, 3, 2], [5, 2, 1], [4, 0], [3, 0], [2, 0], [1, 3, 3]], dead: 4 },
  D: { shape: [[4, 0], [3, 2, 1], [2, 3, 3], [1, 2, 2]], dead: 1 },
  C: { shape: [[5, 3, 3], [4, 2, 2], [3, 0], [2, 1, 1], [1, 0]], dead: 3 },
};

/** Strum a chord, or go string by string, and learn what a finger in the way sounds like. */
export function ChordLab({ names }: { names: string[] }) {
  const { t } = useI18n();
  const { tone } = useSettings();
  const [name, setName] = useState(names[0]);
  const [lazy, setLazy] = useState(false);
  const [ring, ringAt] = useRing();
  const { shape, dead } = SHAPES[name];
  const strum = (chord = name, sloppy = lazy, slow = false) => {
    const { shape, dead } = SHAPES[chord];
    ringAt(shape.filter(([string]) => !(sloppy && string === dead)).map(([string, fret]) => ({ string, fret })));
    const step = slow ? 0.42 : 0.03;
    void phrase(shape.map(([string, fret], i) => ({
      midi: midiOf(string, fret), at: i * step, gain: slow ? 0.9 : 0.62, duration: slow ? 1.6 : 2.6, damping: sloppy && string === dead ? 'dead' : 'open', tone: dead ? 'clean' : tone,
    })));
  };
  const silent = STRINGS.filter((string) => !shape.some(([s]) => s === string));
  return (
    <Toy label={t('chords.label')}>
      {names.length > 1 && <Choices label={t('chords.pick')} options={names} value={name} onChange={(next) => { setName(next); strum(next); }} name={(chord) => chord} />}
      <div className={names.length > 1 ? 'mt-4' : ''}>
        <Neck view={{ from: 0, to: 4 }} label={`${name}. ${t('chords.label')}`} ringing={ring}
          markers={[...shape.map(([string, fret, finger]): Marker => ({ string, fret, finger, kind: lazy && string === dead ? 'bad' : 'now' })), ...silent.map((string): Marker => ({ string, fret: 0, kind: 'mute' }))]}
          onTap={(string) => {
            const spot = shape.find(([s]) => s === string);
            if (!spot) return;
            ringAt([{ string, fret: spot[1] }]);
            void audition(midiOf(string, spot[1]), { damping: lazy && string === dead ? 'dead' : 'open' });
          }} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn-main" onClick={() => strum()}><Icon name="sound" /> {t('chords.strum')}</button>
        <button type="button" className="btn-soft" onClick={() => strum(name, lazy, true)}>{t('chords.slow')}</button>
        {dead && <button type="button" className="btn-soft" aria-pressed={lazy} onClick={() => { setLazy(!lazy); strum(name, !lazy); }}>{t('chords.lazy')}</button>}
      </div>
      <Says title={name}>
        <p>{lazy ? t('chords.dead', { n: dead! }) : !dead ? t('chords.power') : silent.length ? t('chords.skip', { list: silent.toReversed().join(', ') }) : t('chords.all')}</p>
      </Says>
    </Toy>
  );
}

const BOX: [string: number, offset: number, finger: number][] = [
  [6, 0, 1], [6, 3, 4], [5, 0, 1], [5, 2, 3], [4, 0, 1], [4, 2, 3], [3, 0, 1], [3, 2, 3], [2, 0, 1], [2, 3, 4], [1, 0, 1], [1, 3, 4],
];

/** One box of twelve notes. Move it and the key changes. */
export function ScaleBox() {
  const { t, note } = useI18n();
  const [fret, setFret] = useState(5);
  const [ring, ringAt] = useRing();
  const root = midiOf(6, fret);
  const isRoot = (string: number, at: number) => (midiOf(string, at) - root) % 12 === 0;
  const play = (string: number, at: number) => {
    ringAt([{ string, fret: at }]);
    void audition(midiOf(string, at));
  };
  return (
    <Toy label={t('scale.label')}>
      <Neck view={{ from: 1, to: 12 }} label={t('scale.label')} ringing={ring}
        markers={BOX.map(([string, offset, finger]) => ({ string, fret: fret + offset, ...(isRoot(string, fret + offset) ? { kind: 'root' as const, label: letterOf(root) } : { finger }) }))}
        onTap={(string, at) => { if (BOX.some(([s, offset]) => s === string && fret + offset === at)) play(string, at); }} />
      <Slider label={t('scale.slide')} min={1} max={9} step={1} value={fret} onChange={setFret} text={note(root)} />
      <button type="button" className="btn-main mt-3" onClick={() => {
        ringAt([]);
        void audition(BOX.map(([string, offset]) => midiOf(string, fret + offset)), { strum: 0.3, duration: 0.42 });
      }}><Icon name="sound" /> {t('scale.play')}</button>
      <Says title={t('scale.name', { note: note(root) })}><p>{t(fret === 5 ? 'scale.here' : 'scale.moved')}</p></Says>
    </Toy>
  );
}

const MOVES: { id: 'picked' | 'hammerOn' | 'pullOff' | 'slide' | 'bend' | 'vibrato'; notes: [fret: number, finger: number, beats: number, technique?: Technique][] }[] = [
  { id: 'picked', notes: [[5, 1, 1], [7, 3, 2]] },
  { id: 'hammerOn', notes: [[5, 1, 1], [7, 3, 2, 'hammerOn']] },
  { id: 'pullOff', notes: [[7, 3, 1], [5, 1, 2, 'pullOff']] },
  { id: 'slide', notes: [[5, 1, 1], [7, 1, 2, 'slide']] },
  { id: 'bend', notes: [[7, 3, 3, 'bend']] },
  { id: 'vibrato', notes: [[7, 3, 3, 'vibrato']] },
];

function moveScore(move: (typeof MOVES)[number]): Score {
  let time = 0;
  const notes = move.notes.map(([fret, finger, beats, technique], i): Note => {
    const note: Note = {
      id: `n${i + 1}`, string: 3, fret, finger, startTime: time, duration: beats * 0.75,
      ...(i === 0 || move.id === 'picked' ? { pickDirection: i % 2 ? 'up' : 'down' } : {}),
      ...(technique && { techniques: [technique] }),
      ...(technique === 'bend' && { bendSemitones: 2 }),
    };
    time += beats * 0.75;
    return note;
  });
  return { schemaVersion: '1.0', id: `move-${move.id.toLowerCase()}`, metadata: { title: { en: move.id, es: move.id }, source: 'exercise' }, bpm: 80, timeSignature: [4, 4], tuning: { name: 'Standard E', midi: STANDARD_TUNING }, length: 3, notes };
}

/** The ways of making a note without a new pick stroke, side by side. */
export function TechniqueLab() {
  const { t } = useI18n();
  const [id, setId] = useState<(typeof MOVES)[number]['id']>('hammerOn');
  const score = useMemo(() => moveScore(MOVES.find((move) => move.id === id)!), [id]);
  return (
    <div>
      <Choices label={t('moves.pick')} options={MOVES.map((move) => move.id)} value={id} onChange={setId} name={(move) => t(`moves.${move}.name`)} />
      <p className="my-4 min-h-14">{t(`moves.${id}.text`)}</p>
      <ScorePlayer key={id} score={score} compact />
    </div>
  );
}
