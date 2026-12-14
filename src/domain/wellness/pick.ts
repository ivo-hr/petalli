import type { Energy, Mood, PhaseKey, PhysicalSymptom } from '../types';
import type { WellnessContext } from './context';
import { careNoteFor, isAllowed } from './safety';
import type { CareNoteId, TipCategory, WellnessContent, WellnessTip } from './types';

/**
 * How much each signal counts. What you logged always beats a cycle-phase
 * guess: one symptom match (100) outweighs the phase (10) by far. Freshness
 * isn't a weight: a tip already shown in this chat only comes back once the
 * category has run out, and then the one shown longest ago comes first.
 */
export const WEIGHTS = {
  symptom: 100,
  mood: 60,
  energy: 40,
  phase: 10,
} as const;

/** Why a tip was picked, for the "why today" line. */
export type Reason =
  | { kind: 'symptom'; symptom: PhysicalSymptom; when: 'today' | 'recent' }
  | { kind: 'mood'; mood: Mood; when: 'today' | 'recent' }
  | { kind: 'energy'; energy: Energy; when: 'today' | 'recent' }
  | { kind: 'phase'; phase: PhaseKey }
  | { kind: 'general' };

export interface PickedTip {
  tip: WellnessTip;
  reason: Reason;
  careNote?: CareNoteId;
}

/** A small, stable string hash (FNV-1a): same inputs, same order, every time. */
export function stableHash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // Final mix (MurmurHash3's fmix32), so a one-digit change in the date reshuffles the order.
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** The strongest logged signal a tip matches, and its score. */
function match(tip: WellnessTip, ctx: WellnessContext): { score: number; reason: Reason } {
  const when = ctx.loggedWhen === 'today' ? 'today' : 'recent';
  const symptoms = (tip.relevantSymptoms ?? []).filter((s) => ctx.physical.includes(s));
  const moods = (tip.relevantMoods ?? []).filter((m) => ctx.moods.includes(m));
  const energy = ctx.energy !== undefined && (tip.relevantEnergy ?? []).includes(ctx.energy);
  const phase = ctx.phase !== undefined && (tip.relevantPhases ?? []).includes(ctx.phase);
  const score =
    symptoms.length * WEIGHTS.symptom + moods.length * WEIGHTS.mood + (energy ? WEIGHTS.energy : 0) + (phase ? WEIGHTS.phase : 0);
  const reason: Reason = symptoms[0]
    ? { kind: 'symptom', symptom: symptoms[0], when }
    : moods[0]
      ? { kind: 'mood', mood: moods[0], when }
      : energy
        ? { kind: 'energy', energy: ctx.energy!, when }
        : phase
          ? { kind: 'phase', phase: ctx.phase! }
          : { kind: 'general' };
  return { score, reason };
}

/**
 * Picks the next tip for a category: safety filter, then logged symptoms,
 * moods and energy, then the phase, then freshness, then a stable tie-break.
 * Deterministic: same content, context and chat, same tip. Null only when no
 * tip in the category is allowed at all.
 */
export function pickTip(
  content: WellnessContent,
  category: TipCategory,
  ctx: WellnessContext,
  shownIds: readonly string[],
): PickedTip | null {
  const retired = new Set(content.retiredTipIds);
  const ranked = content.tips
    .filter((t) => t.category === category && isAllowed(t, ctx, retired))
    .map((tip) => {
      const { score, reason } = match(tip, ctx);
      return { tip, reason, score, last: shownIds.lastIndexOf(tip.id), tie: stableHash(`${tip.id}|${ctx.today}`) };
    })
    .sort(
      (a, b) =>
        // Fresh tips first; among shown ones, the one shown longest ago (rotation).
        Number(a.last >= 0) - Number(b.last >= 0) ||
        (a.last >= 0 ? a.last - b.last : b.score - a.score) ||
        a.tie - b.tie,
    );
  const best = ranked[0];
  if (!best) return null;
  return { tip: best.tip, reason: best.reason, careNote: careNoteFor(best.tip, ctx) };
}
