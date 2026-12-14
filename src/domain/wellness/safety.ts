import type { WellnessContext } from './context';
import type { CareNoteId, WellnessTip } from './types';

/**
 * Safety first: a hard filter, not a score. Retired tips and tips whose
 * `avoidWhen` matches what was logged never show, whatever else matches.
 */
export function isAllowed(tip: WellnessTip, ctx: WellnessContext, retired: ReadonlySet<string>): boolean {
  if (retired.has(tip.id)) return false;
  return !(tip.avoidWhen ?? []).some((a) =>
    a === 'heavyFlow' ? ctx.heavyFlow : a === 'lowEnergy' ? ctx.energy === 'low' : ctx.physical.includes(a),
  );
}

/**
 * When a tip's "when to get help" card shows. Cards about a symptom show when
 * that symptom (or mood) was logged, so the chat doesn't lecture on calm
 * days; the general ones always follow their tip. Never a diagnosis: the
 * card says when to check, never what something means.
 */
const CARE_WHEN: Record<CareNoteId, (ctx: WellnessContext) => boolean> = {
  periodPain: (c) => c.physical.includes('cramps') || c.physical.includes('pain'),
  heavyBleeding: (c) => c.heavyFlow,
  headache: (c) => c.physical.includes('headache'),
  lowMood: (c) => c.moods.includes('sad') || c.moods.includes('anxious'),
  bleedingBetween: () => false, // nothing in a log tells it apart reliably; kept for later
  newSymptoms: () => true,
  exercise: () => true,
};

export function careNoteFor(tip: WellnessTip, ctx: WellnessContext): CareNoteId | undefined {
  return tip.careNote && CARE_WHEN[tip.careNote](ctx) ? tip.careNote : undefined;
}
