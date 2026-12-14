import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { faceOf, neckOf, type MascotKind, type MascotLook } from '../../domain/types';
import { ANCHORS, Accessories, AccessoriesBehind } from './accessories';
import { CHARACTERS, FLYING, MascotDefs, TalkingContext, type FaceMood } from './characters';

/** happy = ^‿^ eyes (after logging, when tapped, while walking). */
export type MascotMood = 'idle' | 'sleeping' | 'crawling' | 'happy';

/**
 * Petalli's mascot is decorative and never conveys medical information, with
 * one exception: on the Wellness screen it "says" general wellness tips. It
 * never diagnoses, never comments on what a symptom means, and its expression
 * never reacts to symptoms. "When to get help" notes are a plain panel (a
 * "Safety" fold inside the tip's More), not the friend's voice. Greetings keep the old
 * rule (see docs/ARCHITECTURE.md §0).
 */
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
  /** Mouth opens and closes, as if talking. */
  talking?: boolean;
  /** A slow, gentle bob instead of the idle sway (big close-ups, where a sway is too much). */
  bob?: boolean;
}

const faceFor = (mood: MascotMood): FaceMood =>
  mood === 'sleeping' ? 'sleeping' : mood === 'idle' ? 'open' : 'happy';

/** The character as an SVG <g>, centred on (0,0) and facing up. */
export function MascotFigure({ look, mood = 'idle', scale = 1, still = false, talking = false, bob = false }: Props) {
  const Character = CHARACTERS[look.kind] ?? CHARACTERS.ladybug;
  const kind = CHARACTERS[look.kind] ? look.kind : 'ladybug';
  const sleeping = mood === 'sleeping';
  const flying = FLYING.has(kind);
  const blinkDelay = useMemo(() => Math.round(Math.random() * 40) / 10, []);
  const motion = sleeping || still
    ? undefined
    : bob
      ? mood === 'happy' ? 'anim-bounce' : 'anim-bob'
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
        <TalkingContext.Provider value={talking && !sleeping}>
          <Character tint={look.tint} face={faceFor(mood)} blinkDelay={blinkDelay} />
        </TalkingContext.Provider>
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

/** Height ÷ width of the bust frame, the same for every species so layouts can plan for it. */
export const BUST_ASPECT = 0.9;

/**
 * Per-species tweaks to the bust crop, in artwork units: `top` is how many
 * head radii above the head centre the frame starts (room for hats, ears,
 * antennae and wings), `below` how far under the neck it ends, `dx` nudges
 * the frame sideways.
 */
const BUST_TWEAKS: Partial<Record<MascotKind, { top?: number; below?: number; dx?: number }>> = {};

/** The bust frame (viewBox) of a species: from above the head to just below the neck. */
export function bustBox(kind: MascotKind): { x: number; y: number; w: number; h: number } {
  const a = ANCHORS[kind] ?? ANCHORS.ladybug;
  const o = BUST_TWEAKS[kind] ?? {};
  const top = a.headY - a.headR * (o.top ?? 2.2);
  const bottom = a.neckY + (o.below ?? 5.5);
  const h = bottom - top;
  const w = h / BUST_ASPECT;
  return { x: -w / 2 + (o.dx ?? 0), y: top, w, h };
}

/**
 * The friend up close, cropped from the bust up, as if leaning in to talk
 * (the Wellness screen). The size comes from `className`.
 */
export function MascotBust({
  look,
  mood = 'idle',
  talking = false,
  className,
}: {
  look: MascotLook;
  mood?: MascotMood;
  talking?: boolean;
  className?: string;
}) {
  const b = bustBox(look.kind);
  return (
    <svg
      viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`}
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      className={className}
      data-testid="mascot-bust"
      data-kind={look.kind}
    >
      <MascotFigure look={look} mood={mood} talking={talking} bob />
    </svg>
  );
}
