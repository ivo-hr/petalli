import { useCallback, useEffect, useState } from 'react';

/** Tiny History-API router: five top-level sections, no dependency needed. Order = bottom bar = swipe order. */
export const ROUTES = ['/', '/calendar', '/insights', '/wellness', '/settings'] as const;
export type Route = (typeof ROUTES)[number];

function normalize(pathname: string): Route {
  const p = pathname.replace(/\/+$/, '') || '/';
  return (ROUTES as readonly string[]).includes(p) ? (p as Route) : '/';
}

export type Navigate = (to: Route, options?: { replace?: boolean }) => void;

export function useRoute(): [Route, Navigate] {
  const [route, setRoute] = useState<Route>(() => normalize(window.location.pathname));

  useEffect(() => {
    const onPop = () => setRoute(normalize(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  /** `replace` swaps the current history entry instead of adding one (the guided tour). */
  const navigate = useCallback<Navigate>((to, options) => {
    if (normalize(window.location.pathname) !== to) {
      if (options?.replace) window.history.replaceState(window.history.state, '', to);
      else window.history.pushState(null, '', to);
    }
    setRoute(to);
    window.scrollTo({ top: 0 });
  }, []);

  return [route, navigate];
}
