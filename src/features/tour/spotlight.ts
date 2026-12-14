import { useEffect, useState } from 'react';

/** A box on screen (viewport coordinates). */
export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const HOLE_PADDING = 8;

/** The spotlight around a target: padded, kept inside the viewport. */
export function holeFor(rect: Box, vw: number, vh: number, pad = HOLE_PADDING): Box {
  const left = Math.max(4, rect.left - pad);
  const top = Math.max(4, rect.top - pad);
  const right = Math.min(vw - 4, rect.left + rect.width + pad);
  const bottom = Math.min(vh - 4, rect.top + rect.height + pad);
  return { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

export type NarratorPlace = 'top' | 'bottom';

/**
 * Where the friend and bubble go so they don't cover the spotlight: below
 * it when there's room for them there, else above, else on the roomier
 * side in compact form (small avatar, no big friend).
 */
export function placeNarrator(hole: Box | null, vh: number, full: number): { place: NarratorPlace; compact: boolean } {
  if (!hole) return { place: 'bottom', compact: false };
  const below = vh - (hole.top + hole.height);
  const above = hole.top;
  if (below >= full) return { place: 'bottom', compact: false };
  if (above >= full) return { place: 'top', compact: false };
  // Neither side fits the big friend: the roomier side, with a small avatar in the bubble.
  return { place: below >= above ? 'bottom' : 'top', compact: true };
}

const find = (id: string | undefined): HTMLElement | null => {
  if (!id) return null;
  const el = document.querySelector<HTMLElement>(`[data-tour="${id}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? el : null;
};

export interface TargetState {
  /** Which element is spotlighted: the step's target, its fallback, or none. */
  which: 'target' | 'fallback' | 'none' | 'pending';
  rect: Box | null;
}

/** Room left above a scrolled-to target (px). */
const TOP_MARGIN = 20;
/** How long to wait for a target to appear after the screen changes. */
const WAIT_MS = 1200;
/** Give the real target a moment before settling for the fallback. */
const FALLBACK_AFTER_MS = 350;

/**
 * Finds a step's target (or its fallback) once the screen has rendered,
 * scrolls it into view, and keeps its box up to date on resize, scroll and
 * orientation changes.
 */
export function useTarget(key: string, target: string | undefined, fallback: string | undefined, reduceMotion: boolean): TargetState {
  // Tagged with the step it belongs to, so a new step never shows the previous one's spotlight.
  const [tagged, setTagged] = useState<TargetState & { key: string }>({ key, which: target || fallback ? 'pending' : 'none', rect: null });
  const setState = (next: TargetState | ((s: TargetState) => TargetState)) =>
    setTagged((cur) => ({ ...(typeof next === 'function' ? next(cur.key === key ? cur : { which: 'pending', rect: null }) : next), key }));

  useEffect(() => {
    if (!target && !fallback) {
      setState({ which: 'none', rect: null });
      return;
    }
    setState({ which: 'pending', rect: null });
    let el: HTMLElement | null = null;
    let raf = 0;
    let stop = () => {};
    const t0 = performance.now();

    const measure = () => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      setState((s) => ({ ...s, rect: { top: r.top, left: r.left, width: r.width, height: r.height } }));
    };
    const track = (found: HTMLElement, which: 'target' | 'fallback') => {
      el = found;
      // Fixed things (header pill, bottom bar) don't scroll; the rest is brought into view.
      // Scrolled to just below the top, so the friend has the bottom of the screen; targets
      // too close to the end of the page to get there stay low, and the friend goes on top.
      if (getComputedStyle(found).position !== 'fixed' && !found.closest('nav')) {
        const top = window.scrollY + found.getBoundingClientRect().top - TOP_MARGIN;
        window.scrollTo?.({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      setState({ which, rect: null });
      measure();
      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
      ro?.observe(found);
      window.addEventListener('scroll', measure, true);
      window.addEventListener('resize', measure);
      window.addEventListener('orientationchange', measure);
      // Smooth scrolling and layout settling: follow for a little while.
      let follow = 0;
      const settle = () => {
        measure();
        if (performance.now() - t0 < WAIT_MS + 800) follow = requestAnimationFrame(settle);
      };
      follow = requestAnimationFrame(settle);
      stop = () => {
        ro?.disconnect();
        cancelAnimationFrame(follow);
        window.removeEventListener('scroll', measure, true);
        window.removeEventListener('resize', measure);
        window.removeEventListener('orientationchange', measure);
      };
    };
    const look = () => {
      const waited = performance.now() - t0;
      const main = find(target);
      if (main) return track(main, 'target');
      const alt = waited >= FALLBACK_AFTER_MS ? find(fallback) : null;
      if (alt) return track(alt, 'fallback');
      if (waited >= WAIT_MS) return setState({ which: 'none', rect: null });
      raf = requestAnimationFrame(look);
    };
    look();
    return () => {
      cancelAnimationFrame(raf);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (tagged.key !== key) return { which: target || fallback ? 'pending' : 'none', rect: null };
  return { which: tagged.which, rect: tagged.rect };
}
