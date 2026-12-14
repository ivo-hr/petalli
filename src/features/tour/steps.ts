import type { Route } from '../../app/router';
import type { MessageKey } from '../../i18n/en';

/**
 * Bumped when the app changes enough that the tour is worth offering again
 * (existing users then get the "new: a guided tour" toast; it never
 * auto-starts for them).
 */
export const TOUR_VERSION = 1;

export type TourGesture = 'tap' | 'hold' | 'swipe' | 'drag';

/** What the tour knows when it starts (for steps that depend on a feature). */
export type TourContext = Record<string, never>;

/**
 * One stop. Data only: reorder, add or skip stops here without touching the
 * tour component. `target` and `fallbackTarget` are `data-tour` values on
 * the real interface; when neither is on screen the step shows without a
 * spotlight, using `fallbackBodyKey` if there is one.
 */
export interface TourStep {
  id: string;
  /** Screen to be on; undefined = stay where the tour is. */
  route?: Route;
  target?: string;
  /** Spotlighted instead when `target` isn't there (e.g. the seed card), with `fallbackBodyKey`. */
  fallbackTarget?: string;
  gesture?: TourGesture;
  titleKey: MessageKey;
  /** May use {name}. */
  bodyKey: MessageKey;
  /** Wording when `target` isn't on screen. */
  fallbackBodyKey?: MessageKey;
  when?: (ctx: TourContext) => boolean;
}

export const TOUR_STEPS: readonly TourStep[] = [
  { id: 'hello', route: '/', titleKey: 'tour.hello.title', bodyKey: 'tour.hello.body' },
  { id: 'title', route: '/', target: 'title-pill', gesture: 'tap', titleKey: 'tour.title.title', bodyKey: 'tour.title.body' },
  {
    id: 'flower',
    route: '/',
    target: 'flower',
    fallbackTarget: 'seed',
    gesture: 'tap',
    titleKey: 'tour.flower.title',
    bodyKey: 'tour.flower.body',
    fallbackBodyKey: 'tour.flower.fallback',
  },
  {
    id: 'greeting',
    route: '/',
    target: 'greeting',
    gesture: 'hold',
    titleKey: 'tour.greeting.title',
    bodyKey: 'tour.greeting.body',
    fallbackBodyKey: 'tour.greeting.fallback',
  },
  {
    id: 'quick-log',
    route: '/',
    target: 'quick-log',
    gesture: 'hold',
    titleKey: 'tour.quickLog.title',
    bodyKey: 'tour.quickLog.body',
    fallbackBodyKey: 'tour.quickLog.fallback',
  },
  {
    id: 'log-today',
    route: '/',
    target: 'log-today',
    fallbackTarget: 'seed',
    gesture: 'swipe',
    titleKey: 'tour.logToday.title',
    bodyKey: 'tour.logToday.body',
    fallbackBodyKey: 'tour.logToday.fallback',
  },
  {
    id: 'next-period',
    route: '/',
    target: 'next-period',
    titleKey: 'tour.nextPeriod.title',
    bodyKey: 'tour.nextPeriod.body',
    fallbackBodyKey: 'tour.nextPeriod.fallback',
  },
  { id: 'bottom-nav', route: '/', target: 'bottom-nav', gesture: 'swipe', titleKey: 'tour.nav.title', bodyKey: 'tour.nav.body' },
  { id: 'calendar', route: '/calendar', target: 'calendar-grid', gesture: 'drag', titleKey: 'tour.calendar.title', bodyKey: 'tour.calendar.body' },
  {
    id: 'garden',
    route: '/calendar',
    target: 'garden',
    fallbackTarget: 'garden-empty',
    titleKey: 'tour.garden.title',
    bodyKey: 'tour.garden.body',
    fallbackBodyKey: 'tour.garden.fallback',
  },
  {
    id: 'insights',
    route: '/insights',
    target: 'insights',
    fallbackTarget: 'insights-empty',
    titleKey: 'tour.insights.title',
    bodyKey: 'tour.insights.body',
    fallbackBodyKey: 'tour.insights.fallback',
  },
  { id: 'wellness', route: '/wellness', target: 'wellness-buttons', gesture: 'hold', titleKey: 'tour.wellness.title', bodyKey: 'tour.wellness.body' },
  {
    id: 'settings',
    route: '/settings',
    target: 'tour-help',
    gesture: 'tap',
    titleKey: 'tour.settings.title',
    bodyKey: 'tour.settings.body',
    fallbackBodyKey: 'tour.settings.fallback',
  },
  { id: 'done', titleKey: 'tour.done.title', bodyKey: 'tour.done.body' },
];

/** The stops that apply now (`when` false = skipped). */
export function activeSteps(ctx: TourContext = {}): TourStep[] {
  return TOUR_STEPS.filter((s) => !s.when || s.when(ctx));
}
