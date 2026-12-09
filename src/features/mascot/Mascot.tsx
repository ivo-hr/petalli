import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { faceOf, neckOf, type MascotLook } from '../../domain/types';
import { ANCHORS, Accessories, AccessoriesBehind } from './accessories';
import { CHARACTERS, FLYING, MascotDefs, type FaceMood } from './characters';

/** happy = ^‿^ eyes (after logging, when tapped, while walking). */
export type MascotMood = 'idle' | 'sleeping' | 'crawling' | 'happy';

/** Petalli's mascot is decorative only and never conveys medical information. */
export function isSleepyHour(date: Date = new Date()): boolean {
  const h = date.getHours();
  return h >= 22 || h < 7;
}

/** Turns true for `ms` whenever `key` changes (not on first render). */
export function useCheer(key: unknown, ms = 2400): boolean {
  const [cheer, setCheer] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setCheer(true);
    const id = window.setTimeout(() => setCheer(false), ms);
    return () => window.clearTimeout(id);
  }, [key, ms]);
  return cheer;
}

interface Props {
  look: MascotLook;
  mood?: MascotMood;
  /** Scale relative to the ~32-unit artwork. */
  scale?: number;
  /** No idle motion or blinking (many small previews at once). */
  still?: boolean;
}

const faceFor = (mood: MascotMood): FaceMood =>
  mood === 'sleeping' ? 'sleeping' : mood === 'idle' ? 'open' : 'happy';

/** The character as an SVG <g>, centred on (0,0) and facing up. */
export function MascotFigure({ look, mood = 'idle', scale = 1, still = false }: Props) {
  const Character = CHARACTERS[look.kind] ?? CHARACTERS.ladybug;
  const kind = CHARACTERS[look.kind] ? look.kind : 'ladybug';
  const sleeping = mood === 'sleeping';
  const flying = FLYING.has(kind);
  const blinkDelay = useMemo(() => Math.round(Math.random() * 40) / 10, []);
  const motion = sleeping || still
    ? undefined
    : flying
      ? 'anim-hover'
      : mood === 'crawling'
        ? 'anim-crawl'
        : mood === 'happy'
          ? 'anim-bounce'
          : 'anim-idle';
  return (
    <g transform={`scale(${scale})`} aria-hidden="true" data-mood={mood} className={still ? 'm-still' : undefined}>
      <MascotDefs />
      <ellipse cx={0} cy={5} rx={6.5} ry={7.5} fill="#3a2b3b" opacity={0.06} transform="translate(1 1.5)" />
      <g className={motion}>
        <AccessoriesBehind kind={kind} neck={neckOf(look)} accent={look.accent} />
        <Character tint={look.tint} face={faceFor(mood)} blinkDelay={blinkDelay} />
        <Accessories kind={kind} headwear={look.headwear} face={faceOf(look)} neck={neckOf(look)} accent={look.accent} />
      </g>
      {sleeping && (
        <text x={8} y={-12} fontSize={8} fontWeight={800} fill="#6f6375" className="anim-zzz">
          z
        </text>
      )}
    </g>
  );
}

/** Standalone mascot avatar (pickers, greetings). Smiles when tapped if `cheerOnTap`. */
export function MascotAvatar({
  look,
  size = 56,
  mood = 'idle',
  cheerOnTap = false,
}: {
  look: MascotLook;
  size?: number;
  mood?: MascotMood;
  cheerOnTap?: boolean;
}) {
  const [taps, setTaps] = useState(0);
  const cheer = useCheer(taps, 1800);
  return (
    <svg
      width={size}
      height={size}
      viewBox="-20 -22 40 40"
      aria-hidden="true"
      onClick={cheerOnTap ? () => setTaps((n) => n + 1) : undefined}
      className={cheerOnTap ? 'cursor-pointer' : undefined}
    >
      <MascotFigure look={look} mood={cheer ? 'happy' : mood} />
    </svg>
  );
}

/**
 * A close-up of the friend for the accessory wheels: `area` picks the head,
 * face or neck, framed from the character's anchors.
 */
function CloseUp({ look, area, size = 56 }: { look: MascotLook; area: 'head' | 'face' | 'neck'; size?: number }) {
  const a = ANCHORS[look.kind] ?? ANCHORS.ladybug;
  const box =
    area === 'head'
      ? { cy: a.headY - a.headR * 0.55, h: a.headR * 4 }
      : area === 'face'
        ? { cy: a.eyeY + 0.8, h: a.headR * 2.9 }
        : { cy: a.neckY + 3.5, h: 17 };
  return (
    <svg width={size} height={size} viewBox={`${-box.h / 2} ${box.cy - box.h / 2} ${box.h} ${box.h}`} aria-hidden="true">
      <MascotFigure look={look} still />
    </svg>
  );
}

/** Same look, field by field (looks are rebuilt on every render). */
const sameLook = (a: MascotLook, b: MascotLook) => {
  const ka = Object.keys(a) as (keyof MascotLook)[];
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
};

/** Close-ups are drawn by the dozen in Settings: skip redraws when nothing changed. */
export const MascotCloseUp = memo(CloseUp, (a, b) => a.area === b.area && a.size === b.size && sameLook(a.look, b.look));
