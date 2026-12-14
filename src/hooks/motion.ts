/**
 * Reduced motion from the in-app setting (or the system when it's "system").
 * Read from preferences, not <html data-motion>, which the app only sets
 * after the first render.
 */
export function prefersReducedMotion(pref: 'on' | 'off' | 'system' | undefined): boolean {
  if (pref === 'on') return true;
  if (pref === 'off') return false;
  return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}
