import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { Route } from '../../app/router';
import { useBackToClose } from '../../components/useBackToClose';
import { activeSteps, type TourStep } from './steps';

/**
 * Anyone can ask for the tour (the "?" bubble, the About row, the
 * first-run trigger, the "new" toast); the Shell owns it.
 */
let requested = 0;
const listeners = new Set<() => void>();
export function startTour() {
  requested++;
  for (const l of listeners) l();
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export type TourEnd = 'done' | 'skip' | 'back';

interface Running {
  index: number;
  /** Where the tour started: it comes back here at the end. */
  startRoute: Route;
  startScroll: number;
  /** Focus goes back here afterwards (e.g. the "?" bubble). */
  returnFocus: HTMLElement | null;
}

/**
 * The tour's state: which step, moving between screens (replacing the
 * history entry, so the tour doesn't fill the back stack), and coming back
 * to the starting screen, scroll and focus at the end. The phone's back
 * button closes it.
 */
export function useTour({
  route,
  navigate,
  onEnd,
}: {
  route: Route;
  navigate: (to: Route, options?: { replace?: boolean }) => void;
  /** Finishing and skipping both count as "seen". */
  onEnd: (how: TourEnd) => void;
}) {
  const steps = useMemo(() => activeSteps(), []);
  const [running, setRunning] = useState<Running | null>(null);
  const routeRef = useRef(route);
  routeRef.current = route;

  const start = useCallback(() => {
    setRunning((r) =>
      r ?? {
        index: 0,
        startRoute: routeRef.current,
        startScroll: window.scrollY,
        returnFocus: document.activeElement instanceof HTMLElement ? document.activeElement : null,
      },
    );
  }, []);

  // Requests from elsewhere (the store above).
  const asked = useSyncExternalStore(subscribe, () => requested);
  const seen = useRef(asked);
  useEffect(() => {
    if (asked !== seen.current) {
      seen.current = asked;
      start();
    }
  }, [asked, start]);

  const runningRef = useRef(running);
  runningRef.current = running;
  const end = useCallback(
    (how: TourEnd) => {
      const r = runningRef.current;
      if (!r) return;
      runningRef.current = null;
      setRunning(null);
      if (routeRef.current !== r.startRoute) navigate(r.startRoute, { replace: true });
      // The element may have been redrawn while the tour moved around (the "?" bubble only
      // exists on Settings): find it again by its marker once the screen is back.
      const refocus = (tries: number) => {
        let el = r.returnFocus;
        if (el && !el.isConnected) {
          const key = el.dataset.tour ? `[data-tour="${el.dataset.tour}"]` : el.dataset.testid ? `[data-testid="${el.dataset.testid}"]` : null;
          el = key ? document.querySelector<HTMLElement>(key) : null;
        }
        if (el) el.focus();
        else if (tries > 0) window.setTimeout(() => refocus(tries - 1), 50);
      };
      window.setTimeout(() => {
        window.scrollTo({ top: r.startScroll });
        refocus(10);
      }, 0);
      onEnd(how);
    },
    [navigate, onEnd],
  );

  useBackToClose(!!running, () => end('back'));

  const step: TourStep | undefined = running ? steps[running.index] : undefined;

  // Each step is on its own screen.
  useEffect(() => {
    if (step?.route && step.route !== routeRef.current) navigate(step.route, { replace: true });
  }, [step, navigate]);

  const next = useCallback(() => {
    if (!running) return;
    if (running.index >= steps.length - 1) end('done');
    else setRunning({ ...running, index: running.index + 1 });
  }, [running, steps.length, end]);
  const back = useCallback(() => {
    if (running && running.index > 0) setRunning({ ...running, index: running.index - 1 });
  }, [running]);

  return { running: !!running, step, index: running?.index ?? 0, total: steps.length, start, next, back, skip: () => end('skip') };
}
