import { useEffect, useRef, useState } from 'react';
import { hasTypedOut, setTypingOut } from './session';

/** Roughly how fast the friend "types", per character. */
export const CHAR_MS = 16;
/** Short lines still take a moment; long tips never take ages. */
export const MIN_MS = 500;
export const MAX_MS = 2200;

/**
 * Types a bubble's text out, once per session: returns how many characters
 * show so far. Skipped with reduced motion, for bubbles already typed out
 * (coming back to the tab), and by `skip()` (tapping the bubble).
 */
export function useTypeOut(id: number, total: number, reduceMotion: boolean) {
  const animate = useRef(!hasTypedOut(id) && !reduceMotion && total > 0).current;
  const [count, setCount] = useState(animate ? 0 : total);
  const raf = useRef(0);
  const skipRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!animate) return;
    setTypingOut(id, true, () => skipRef.current());
    const ms = Math.min(MAX_MS, Math.max(MIN_MS, total * CHAR_MS));
    const t0 = performance.now();
    // Read the clock here rather than trusting the frame's timestamp (not every runtime uses the same clock).
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      setCount(Math.round(k * total));
      if (k < 1) raf.current = requestAnimationFrame(step);
      else setTypingOut(id, false);
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf.current);
      setTypingOut(id, false); // leaving mid-sentence: it counts as said
    };
    // Runs once: a bubble types out when it first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const skip = () => {
    if (count >= total) return;
    cancelAnimationFrame(raf.current);
    setCount(total);
    setTypingOut(id, false);
  };
  skipRef.current = skip;
  return { count, done: count >= total, skip };
}

/** Splits a typed-out count across several texts shown one after another. */
export function splitCount(texts: readonly string[], count: number): number[] {
  let left = count;
  return texts.map((t) => {
    const n = Math.max(0, Math.min(t.length, left));
    left -= t.length;
    return n;
  });
}
