import { useState } from 'react';
import { GuitarDrawing } from '../components/GuitarDrawing';
import { Icon } from '../components/Icon';
import { guitarById, PARTS, type PartId } from '../content/guitars';
import { useI18n } from '../i18n';
import { audition } from '../lib/audio/engine';
import { useSettings } from '../lib/settings';
import { Choices, Says, Toy } from './parts';

type Demo = { id: 'neckPickup' | 'bridgePickup' | 'toneOpen' | 'toneClosed' | 'volumeLow' | 'volumeFull' | 'fretUp' | 'pegUp' | 'openString'; play: (double: boolean) => void };

const CHORD = [40, 47, 52, 55, 59, 64];
const DEMOS: Partial<Record<PartId, Demo[]>> = {
  tuners: [{ id: 'pegUp', play: () => void audition(45, { slideFrom: 43, duration: 2 }) }],
  frets: [{ id: 'fretUp', play: () => void audition([64, 65, 67, 69], { strum: 0.35, duration: 0.6 }) }],
  strings: [{ id: 'openString', play: () => void audition(CHORD.map((midi, i) => [40, 45, 50, 55, 59, 64][i] ?? midi), { strum: 0.4, duration: 1 }) }],
  pickups: [
    { id: 'neckPickup', play: (double) => void audition(CHORD, { pickup: 'neck', double, knob: 0.72, gain: 0.7 }) },
    { id: 'bridgePickup', play: (double) => void audition(CHORD, { pickup: 'bridge', double, gain: 0.7 }) },
  ],
  selector: [
    { id: 'neckPickup', play: (double) => void audition(CHORD, { pickup: 'neck', double, knob: 0.72, gain: 0.7 }) },
    { id: 'bridgePickup', play: (double) => void audition(CHORD, { pickup: 'bridge', double, gain: 0.7 }) },
  ],
  volume: [
    { id: 'volumeLow', play: () => void audition(CHORD, { gain: 0.14 }) },
    { id: 'volumeFull', play: () => void audition(CHORD, { gain: 0.75 }) },
  ],
  tone: [
    { id: 'toneClosed', play: () => void audition(CHORD, { knob: 0.05, gain: 0.9 }) },
    { id: 'toneOpen', play: () => void audition(CHORD, { gain: 0.7 }) },
  ],
};

export function Anatomy({ onPick }: { onPick?: (part: PartId) => void }) {
  const { t } = useI18n();
  const { guitar: id, leftHanded } = useSettings();
  const guitar = guitarById(id);
  const [part, setPart] = useState<PartId | null>(null);
  const double = guitar.pickups[0].kind === 'humbucker';
  const pick = (next: PartId) => {
    setPart(next);
    onPick?.(next);
  };

  if (onPick) {
    return (
      <div>
        <GuitarDrawing guitar={guitar} mirrored={leftHanded} label="" onPart={pick} selected={part} className="mx-auto h-[34rem] max-w-full" />
        <div className="mt-4"><Choices label={t('anatomy.parts')} options={PARTS} value={part} onChange={pick} name={(option) => t(`anatomy.${option}.name`)} /></div>
      </div>
    );
  }

  return (
    <Toy label={t('anatomy.label')}>
      <div className="grid gap-6 sm:grid-cols-[minmax(0,15rem)_1fr]">
        <GuitarDrawing guitar={guitar} mirrored={leftHanded} label={guitar.name} onPart={pick} selected={part} className="mx-auto h-[30rem] max-w-full sm:h-[38rem]" />
        <div>
          <Choices label={t('anatomy.parts')} options={PARTS} value={part} onChange={pick} name={(option) => t(`anatomy.${option}.name`)} />
          <Says title={part ? t(`anatomy.${part}.name`) : t('anatomy.start')}>
            {part ? (
              <>
                <p className="text-bone">{t(`anatomy.${part}.what`)}</p>
                <p className="mt-2">{t(`anatomy.${part}.sound`)}</p>
              </>
            ) : <p>{t('anatomy.startHelp', { guitar: `${guitar.brand} ${guitar.name}` })}</p>}
          </Says>
          {part && DEMOS[part] && (
            <div className="mt-4 flex flex-wrap gap-2">
              {DEMOS[part].map((demo) => (
                <button key={demo.id} type="button" className="btn-soft" onClick={() => demo.play(double)}>
                  <Icon name="sound" /> {t(`anatomy.demos.${demo.id}`)}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Toy>
  );
}
