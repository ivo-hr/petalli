import type { ReactNode } from 'react';

/**
 * Each release is named after a dessert and gets a small drawing of it,
 * shown in Settings › About. Add the next one here under its release name
 * (package.json "releaseName"); a release without a drawing shows none.
 */

/** The churro's ridges: stacked strokes along the same path, outline first. */
const CHURRO_LAYERS: [number, string][] = [
  [10.8, '#a8621f'],
  [9, '#dc9440'],
  [6.6, '#f3bb66'],
  [4.6, '#dc9440'],
  [2.4, '#f3bb66'],
  [0.9, '#b97027'],
];

function Strand({ d, cap = 'round' }: { d: string; cap?: 'round' | 'butt' }) {
  return (
    <>
      {CHURRO_LAYERS.map(([w, c]) => (
        <path key={w} d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap={cap} strokeLinejoin="round" />
      ))}
    </>
  );
}

/** Six-pointed star (outer radius 4.8, inner 2.9) centred on (0,0): the nozzle's shape. */
const STAR =
  Array.from({ length: 12 }, (_, i) => {
    const a = (Math.PI / 6) * i - Math.PI / 2;
    const r = i % 2 ? 2.9 : 4.8;
    return `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
  }).join('') + 'Z';

/** A churro's cut end: the star shape of the piping nozzle. */
function StarEnd({ x, y, angle }: { x: number; y: number; angle: number }) {
  return (
    <path
      d={STAR}
      transform={`translate(${x} ${y}) rotate(${angle})`}
      fill="#e7a452"
      stroke="#a8621f"
      strokeWidth={1}
      strokeLinejoin="round"
    />
  );
}

/** 0.4.0 "churro": a Spanish churro de lazo, the sugared teardrop loop with crossed ends. */
function Churro() {
  return (
    <>
      {/* The whole loop, then the strand that passes over at the crossing drawn again on top. */}
      <Strand d="M18 56C26 46 44 34 44 22C44 12 38 7 32 7C26 7 20 12 20 22C20 34 38 46 46 56" />
      <Strand d="M26.55 35.92C29.88 39.9 34.02 43.78 37.88 47.5" cap="butt" />
      <StarEnd x={18} y={56} angle={-39} />
      <StarEnd x={46} y={56} angle={39} />
      <g fill="#fffaf0">
        {[
          [21.9, 49.1],
          [41.9, 33],
          [40.9, 15.1],
          [36.1, 5.9],
          [28.3, 9.6],
          [19.3, 14.9],
          [24.5, 30],
          [42, 54.2],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={0.9} />
        ))}
      </g>
    </>
  );
}

const RELEASE_ART: Record<string, () => ReactNode> = {
  churro: Churro,
};

/** The current release's dessert, if it has one. */
export function ReleaseArt({ name, label, className }: { name: string; label: string; className?: string }) {
  const Art = RELEASE_ART[name];
  if (!Art) return null;
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={label} data-testid="release-art" data-release={name}>
      <Art />
    </svg>
  );
}
