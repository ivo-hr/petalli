import type { WellnessContent } from '../types';
import { foods } from './foods';
import { retiredTipIds } from './retired';
import { sources } from './sources';
import { calmTips } from './tips/calm';
import { comfortTips } from './tips/comfort';
import { foodTips } from './tips/food';
import { moveTips } from './tips/move';

/** Bumped whenever any tip, food or source changes. */
export const CONTENT_VERSION = 1;

/**
 * The whole Wellness database. Loaded with a dynamic import() the first time
 * the Wellness screen asks for a tip, so it ships as its own chunk (precached
 * for offline like every other built file).
 */
export const content: WellnessContent = {
  version: CONTENT_VERSION,
  sources,
  foods,
  tips: [...foodTips, ...moveTips, ...comfortTips, ...calmTips],
  retiredTipIds,
};
