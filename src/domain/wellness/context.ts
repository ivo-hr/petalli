import { addDays, type IsoDate } from '../dates';
import type { DailyLog, Energy, Mood, PhaseKey, PhysicalSymptom } from '../types';

/** What the tip engine knows about today. Absent means "not recorded", never "no". */
export interface WellnessContext {
  today: IsoDate;
  /** From the cycle engine; missing when there's no (fresh) cycle data. */
  phase?: PhaseKey;
  physical: PhysicalSymptom[];
  moods: Mood[];
  energy?: Energy;
  heavyFlow: boolean;
  sleepHours?: number;
  /** Where the logged signals came from: today, the two days before, or nowhere. */
  loggedWhen: 'today' | 'recent' | 'none';
}

/** Today's log counts if it has any of these; otherwise the two days before fill in. */
const hasSignals = (log: DailyLog | undefined): log is DailyLog =>
  !!log && (!!log.physical?.length || !!log.mood?.length || log.energy !== undefined || log.flow !== undefined);

const uniq = <T,>(xs: T[]): T[] => [...new Set(xs)];

/**
 * Builds the context from the logs: today's entry, or, when today has nothing
 * logged yet, the two days before (symptoms and moods merged, the latest
 * energy). Custom symptoms are free text and are ignored.
 */
export function buildWellnessContext(
  logs: readonly DailyLog[],
  today: IsoDate,
  current?: { phase: PhaseKey; stale: boolean } | null,
): WellnessContext {
  const byDate = new Map(logs.map((l) => [l.date, l]));
  const todays = byDate.get(today);
  const window = hasSignals(todays)
    ? [todays]
    : [byDate.get(addDays(today, -1)), byDate.get(addDays(today, -2))].filter(hasSignals);
  const loggedWhen = hasSignals(todays) ? 'today' : window.length ? 'recent' : 'none';
  return {
    today,
    phase: current && !current.stale ? current.phase : undefined,
    physical: uniq(window.flatMap((l) => l.physical ?? [])),
    moods: uniq(window.flatMap((l) => l.mood ?? [])),
    energy: window.find((l) => l.energy !== undefined)?.energy,
    heavyFlow: window.some((l) => l.flow === 'heavy'),
    sleepHours: todays?.sleepHours,
    loggedWhen,
  };
}
