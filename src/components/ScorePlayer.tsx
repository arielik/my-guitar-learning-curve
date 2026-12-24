import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useI18n } from '../i18n';
import { useFrame } from '../lib/hooks';
import { viewFor } from '../lib/neck';
import { chordAt, letterOf, midiOf, type Note, type Score } from '../lib/score';
import { settings, useSettings } from '../lib/settings';
import { useStore } from '../lib/store';
import { Timeline } from '../lib/timeline';
import { Transport } from '../lib/transport';
import { FrettingHand } from './FrettingHand';
import { Icon } from './Icon';
import { Neck, type Marker } from './Neck';
import { PickingHand } from './PickingHand';
import { TabView } from './TabView';

interface Props {
  score: Score;
  startSpeed?: number;
  /** Only tab, neck and a play button: for a two-second example inside a step. */
  compact?: boolean;
  /** Above the tab: for example, a video that keeps the time. */
  above?: (transport: Transport) => ReactNode;
  /** Under the controls. */
  below?: (transport: Transport) => ReactNode;
}

const SPEEDS = [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];

export function ScorePlayer(props: Props) {
  // A new score gets a new player, with nothing left over from the last one.
  return <Player key={props.score.id + props.score.notes.length + props.score.length} {...props} />;
}

function Player({ score, startSpeed = 1, compact, above, below }: Props) {
  const { t, loc } = useI18n();
  const { tone } = useSettings();
  const [transport] = useState(() => {
    const created = new Transport(score);
    created.state.set({ speed: startSpeed, countIn: !compact });
    return created;
  });
  const timeline = useMemo(() => new Timeline(score), [score]);
  const { status, speed, loop, metronome, countIn } = useStore(transport.state);
  const playing = status !== 'stopped';
  useEffect(() => () => transport.dispose(), [transport]);

  const loopIs = (from: number, to: number) => loop !== null && Math.abs(loop.from - from) < 0.01 && Math.abs(loop.to - to) < 0.01;

  return (
    <div className="panel overflow-hidden">
      {above?.(transport)}
      {!compact && (score.sections?.length ?? 0) > 0 && (
        <div role="group" aria-label={t('player.sections')} className="flex gap-2 overflow-x-auto px-3 pt-3">
          {score.sections!.map((section) => {
            const active = loopIs(section.startTime, section.endTime);
            return (
              <button key={section.id} type="button" aria-pressed={active} className="btn-soft shrink-0 text-sm"
                onClick={() => {
                  transport.setLoop(active ? null : { from: section.startTime, to: section.endTime });
                  if (!active) transport.seek(section.startTime);
                }}>
                <Icon name="loop" className="size-4" />
                {loc(section.name)}
              </button>
            );
          })}
        </div>
      )}
      <div className="pt-3"><TabView score={score} transport={transport} timeline={timeline} /></div>
      <div className={`border-line grid items-center gap-x-4 border-t ${compact ? '' : 'sm:grid-cols-[1fr_13rem]'}`}>
        <LiveNeck score={score} transport={transport} timeline={timeline} />
        {!compact && <div className="border-line mx-auto w-full max-w-60 px-3 pb-3 max-sm:border-t sm:pt-3">
          <PickingHand timeline={timeline} position={() => transport.position()} moving={() => transport.state.get().status === 'playing'} />
        </div>}
      </div>

      <div className="border-line bg-cab-2/50 space-y-4 border-t p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-main min-w-32 text-lg" onClick={() => transport.toggle()}>
            <Icon name={playing ? 'pause' : 'play'} />
            {playing ? t('player.pause') : t('player.play')}
          </button>
          {!compact && <><button type="button" className="btn-soft w-11 px-0" aria-label={t('player.restart')} title={t('player.restart')} onClick={() => transport.seek(loop?.from ?? 0)}>
            <Icon name="restart" />
          </button>
          <button type="button" className="btn-soft" aria-pressed={metronome} onClick={() => transport.state.set({ metronome: !metronome })}>
            <Icon name="metronome" />
            {t('player.metronome')}
          </button>
          <button type="button" className="btn-soft" aria-pressed={countIn} onClick={() => transport.state.set({ countIn: !countIn })}>
            {t('player.countIn')}
          </button></>}
          <div role="group" aria-label={t('player.tone')} className="flex gap-1">
            {(['clean', 'drive'] as const).map((value) => (
              <button key={value} type="button" className="btn-soft" aria-pressed={tone === value} onClick={() => settings.set({ tone: value })}>
                {t(`player.tones.${value}`)}
              </button>
            ))}
          </div>
        </div>
        {!compact && <><label className="flex items-center gap-3">
          <span className="shrink-0 font-medium">{t('player.speed')}</span>
          <input type="range" min={0} max={SPEEDS.length - 1} step={1} value={Math.max(0, SPEEDS.indexOf(speed))} aria-valuetext={`${Math.round(speed * 100)}%`}
            onChange={(event) => transport.setSpeed(SPEEDS[Number(event.target.value)])} className="accent-accent h-11 min-w-0 grow" />
          <output className="w-24 shrink-0 text-right font-mono text-sm">{Math.round(speed * 100)}%<span className="text-smoke block text-xs">{Math.round(score.bpm * speed)} bpm</span></output>
        </label>
        <BarStrip transport={transport} /></>}
        {below?.(transport)}
      </div>
    </div>
  );
}

function LiveNeck({ score, transport, timeline }: { score: Score; transport: Transport; timeline: Timeline }) {
  const { t, note: name } = useI18n();
  const view = useMemo(() => viewFor(score.notes), [score]);
  const [moment, setMoment] = useState<{ key: string; now: Note[]; next: readonly Note[]; playing: boolean; chord?: string }>({ key: '', now: [], next: [], playing: false });

  useFrame(() => {
    const time = transport.position();
    const playing = transport.state.get().status === 'playing';
    const index = timeline.indexAt(time);
    const now = timeline.sounding(time);
    const key = `${index}/${now.map((note) => note.id).join()}/${playing}`;
    if (key === moment.key) return;
    setMoment({ key, now, next: timeline.groups[index + 1] ?? [], playing, chord: chordAt(score, time) });
  });

  const { now, next, playing, chord } = moment;
  const same = (a: Note, b: Note) => a.string === b.string && a.fret === b.fret;
  const markers: Marker[] = [
    ...next.filter((note) => !now.some((other) => same(note, other))).map((note): Marker => ({ string: note.string, fret: note.fret, finger: note.finger, kind: 'next' })),
    ...now.map((note): Marker => ({ string: note.string, fret: note.fret, finger: note.finger })),
  ];
  const { midi } = score.tuning;
  const fingers = score.notes.some((note) => note.finger);
  const title = chord ?? (now.length === 1 ? name(midiOf(now[0].string, now[0].fret, midi)) : now.length ? letterOf(midiOf(now[0].string, now[0].fret, midi)) : '');

  return (
    <div className="min-w-0 px-2 py-3">
      <p className="mb-1 flex h-7 items-baseline gap-3 px-2">
        <span className="plate text-accent text-xl">{title}</span>
        {now.length === 1 && <span className="text-ash text-sm">{t('neck.spot', { string: now[0].string, fret: now[0].fret })}</span>}
      </p>
      <Neck view={view} label={t('neck.live')} markers={markers} top={fingers ? 54 : 18}
        ringing={playing ? now.map((note) => ({ string: note.string, fret: note.fret, key: note.id })) : []}>
        {(g) => fingers && <FrettingHand g={g} held={() => timeline.held(transport.position() + 0.09)} />}
      </Neck>
    </div>
  );
}

/** One cell per bar. Tap a bar to repeat it, tap another to stretch the loop, tap the only one again to let go. */
function BarStrip({ transport }: { transport: Transport }) {
  const { t } = useI18n();
  const { loop } = useStore(transport.state);
  const anchor = useRef<number | null>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const { bars } = transport;
  const count = bars.length - 1;
  const inside = (bar: number) => loop !== null && bars[bar] >= loop.from - 0.01 && bars[bar + 1] <= loop.to + 0.01;
  const chosen = Array.from({ length: count }, (_, bar) => bar).filter(inside);
  const current = useRef(-1);

  useFrame(() => {
    const time = transport.position();
    const bar = Math.min(count - 1, bars.findLastIndex((start) => start <= time + 0.002));
    if (bar === current.current) return;
    cells.current[current.current]?.removeAttribute('aria-current');
    cells.current[bar]?.setAttribute('aria-current', 'true');
    current.current = bar;
  });

  const tap = (bar: number) => {
    if (loop && chosen.length === 1 && chosen[0] === bar) {
      anchor.current = null;
      transport.setLoop(null);
      return;
    }
    const start = chosen.length === 1 ? (anchor.current ?? chosen[0]) : bar;
    anchor.current = start;
    const [a, b] = start <= bar ? [start, bar] : [bar, start];
    transport.setLoop({ from: bars[a], to: bars[b + 1] });
  };

  return (
    <div>
      <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
        <p className="text-ash text-sm">
          {chosen.length === 0 ? t('player.loopHelp') : chosen.length === 1 ? t('player.loopOne', { n: chosen[0] + 1 }) : t('player.loopMany', { from: chosen[0] + 1, to: chosen[chosen.length - 1] + 1 })}
        </p>
        {loop && <button type="button" className="link min-h-8 shrink-0 text-sm font-semibold" onClick={() => transport.setLoop(null)}>{t('player.loopOff')}</button>}
      </div>
      <div role="group" aria-label={t('player.bars')} className="grid gap-1" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${count > 24 ? 34 : 38}px, 1fr))` }}>
        {Array.from({ length: count }, (_, bar) => (
          <button key={bar} ref={(node) => { cells.current[bar] = node; }} type="button" aria-pressed={inside(bar)} aria-label={t('player.barN', { n: bar + 1 })} onClick={() => tap(bar)}
            className="border-line bg-stage text-ash aria-pressed:bg-accent aria-pressed:text-accent-ink aria-[current=true]:border-accent h-10 rounded-md border-2 font-mono text-sm font-semibold">
            {bar + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
