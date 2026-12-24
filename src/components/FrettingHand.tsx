import { useRef } from 'react';
import { useFrame, useReducedMotion } from '../lib/hooks';
import { FINGER_COLORS, handPose, type NeckGeometry } from '../lib/neck';
import type { Note } from '../lib/score';

interface Props {
  g: NeckGeometry;
  /** The notes to hold down at this moment. Asked on every frame. */
  held: () => readonly Note[];
}

interface Finger {
  x: number;
  y: number;
  press: number;
}

/**
 * The fretting hand, seen by the player leaning over the guitar: the fingers come over the thin-string edge.
 * It moves towards the next notes by itself, so it can be drawn from any score.
 */
export function FrettingHand({ g, held }: Props) {
  const knuckles = useRef<SVGPathElement>(null);
  const paths = useRef<(SVGGElement | null)[]>([]);
  const fingers = useRef<Finger[] | null>(null);
  const reduced = useReducedMotion();
  // Fingers grow with the drawing, but always leave the next string in sight.
  const thickness = g.width < 520 ? g.gap * 0.74 : g.gap * 0.95;

  useFrame((seconds) => {
    const pose = handPose(held());
    const resting = fingers.current;
    const targets: Finger[] = [0, 1, 2, 3].map((i) => {
      const tip = pose?.[i];
      if (tip) return { x: g.spotX(tip.fret), y: g.stringY(tip.string) - (tip.pressing ? 0 : g.gap * 0.2), press: tip.pressing ? 1 : 0 };
      return { x: resting?.[i].x ?? g.spotX(i + 1), y: g.stringY(1) - g.gap * 0.75, press: 0 };
    });
    const step = reduced || !resting ? 1 : 1 - Math.exp(-seconds / 0.045);
    fingers.current = targets.map((target, i) => {
      const from = resting?.[i] ?? target;
      return { x: from.x + (target.x - from.x) * step, y: from.y + (target.y - from.y) * step, press: from.press + (target.press - from.press) * step };
    });

    const xs = fingers.current.map((finger) => finger.x);
    const centre = xs.reduce((sum, x) => sum + x, 0) / 4;
    const side = Math.sign(g.spotX(2) - g.spotX(1)) || 1;
    const roots = fingers.current.map((finger, i) => centre + (finger.x - centre) * 0.62 + side * (i - 1.5) * thickness * 0.4);
    knuckles.current?.setAttribute('d', `M${Math.min(...roots)} ${-thickness * 0.2}Q${centre} ${thickness * 0.35} ${Math.max(...roots)} ${-thickness * 0.2}`);
    fingers.current.forEach((finger, i) => {
      const group = paths.current[i];
      if (!group) return;
      const root = roots[i];
      const middle = { x: (finger.x + root) / 2 + (finger.x - root) * 0.3, y: Math.min(finger.y - g.gap * 0.6, finger.y * 0.42) };
      const d = `M${root} ${-thickness}Q${middle.x} ${middle.y} ${finger.x} ${finger.y}`;
      group.style.opacity = String(0.5 + finger.press * 0.5);
      for (const path of group.querySelectorAll('path')) path.setAttribute('d', d);
      const nail = group.querySelector('circle')!;
      nail.setAttribute('cx', String(finger.x));
      nail.setAttribute('cy', String(finger.y));
    });
  });

  return (
    <g aria-hidden="true">
      {[1, 2, 3, 4].map((finger, i) => (
        <g key={finger} ref={(node) => { paths.current[i] = node; }}>
          <path fill="none" stroke="#0d0c0e" strokeOpacity="0.7" strokeWidth={thickness + 3} strokeLinecap="round" />
          <path fill="none" stroke="#6b5148" strokeOpacity="0.92" strokeWidth={thickness} strokeLinecap="round" />
          <path fill="none" stroke={FINGER_COLORS[finger]} strokeOpacity="0.3" strokeWidth={thickness * 0.45} strokeLinecap="round" />
          <circle r={thickness * 0.42} fill={FINGER_COLORS[finger]} fillOpacity="0.55" />
        </g>
      ))}
      <path ref={knuckles} fill="none" stroke="#6b5148" strokeWidth={thickness * 1.3} strokeLinecap="round" />
    </g>
  );
}
