import { useEffect, useRef, useState, type RefObject } from 'react';
import { compareIso, dateRange, type IsoDate } from '../../domain/dates';
import { touchClaim } from '../../components/gestures';

/** Hold this long on a day to start selecting several. */
export const SELECT_HOLD_MS = 450;
const MOVE_TOLERANCE = 10;
/** While selecting, holding the finger this close (px) to the top or bottom edge scrolls the calendar. */
const AUTO_SCROLL_EDGE = 44;
const AUTO_SCROLL_MAX = 14; // px per frame

export interface DayRange {
  from: IsoDate;
  to: IsoDate;
}

/** The range in date order, with days after `today` left out (they can't be logged). */
export function rangeDates(range: DayRange, today: IsoDate): IsoDate[] {
  const [a, b] = compareIso(range.from, range.to) <= 0 ? [range.from, range.to] : [range.to, range.from];
  return dateRange(a, b).filter((d) => compareIso(d, today) <= 0);
}

const dateAt = (x: number, y: number): IsoDate | undefined =>
  (document.elementFromPoint?.(x, y)?.closest('[data-date]') as HTMLElement | null)?.dataset.date as IsoDate | undefined;

/**
 * Gestures on the scrolling calendar (`ref` is the scroller itself):
 * - vertical swipes scroll it natively;
 * - hold a day, then drag: every day between the two is selected, across
 *   months too (dragging near the top or bottom edge scrolls), and letting
 *   go hands the range over (`onSelect`).
 * A tap still opens the day as before.
 */
export function useGridGestures(
  ref: RefObject<HTMLElement | null>,
  { onSelect, today }: { onSelect: (dates: IsoDate[]) => void; today: IsoDate },
): DayRange | null {
  const [range, setRange] = useState<DayRange | null>(null);
  const handlers = useRef({ onSelect, today });
  handlers.current = { onSelect, today };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start: { x: number; y: number; date?: IsoDate; id: number } | null = null;
    let mode: 'pending' | 'select' | 'none' = 'none';
    let timer: number | undefined;
    let current: DayRange | null = null;
    let swallowClick = false;
    let pointerAt: { x: number; y: number } | null = null;
    let frame = 0;

    const extendTo = (x: number, y: number) => {
      const date = dateAt(x, y);
      if (date && current && date !== current.to) {
        current = { ...current, to: date };
        setRange(current);
      }
    };

    // Scrolls while the finger rests near an edge, faster the closer it gets.
    const autoScroll = () => {
      frame = 0;
      if (mode !== 'select' || !pointerAt) return;
      const box = el.getBoundingClientRect();
      const fromTop = pointerAt.y - box.top;
      const fromBottom = box.bottom - pointerAt.y;
      const speed = (depth: number) => Math.min(AUTO_SCROLL_MAX, ((AUTO_SCROLL_EDGE - depth) / AUTO_SCROLL_EDGE) * AUTO_SCROLL_MAX);
      const v = fromTop < AUTO_SCROLL_EDGE ? -speed(fromTop) : fromBottom < AUTO_SCROLL_EDGE ? speed(fromBottom) : 0;
      if (v !== 0 && box.height > 0) {
        el.scrollTop += v;
        extendTo(pointerAt.x, pointerAt.y);
      }
      frame = window.requestAnimationFrame(autoScroll);
    };

    const end = () => {
      window.clearTimeout(timer);
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      start = null;
      pointerAt = null;
      mode = 'none';
      touchClaim.active = false;
    };

    const onDown = (e: PointerEvent) => {
      if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const date = (e.target as Element | null)?.closest?.('[data-date]')?.getAttribute('data-date') as IsoDate | undefined;
      start = { x: e.clientX, y: e.clientY, date, id: e.pointerId };
      mode = 'pending';
      swallowClick = false;
      if (date)
        timer = window.setTimeout(() => {
          if (mode !== 'pending' || !start?.date) return;
          mode = 'select';
          touchClaim.active = true; // the drag belongs to the selection now
          navigator.vibrate?.(15);
          current = { from: start.date, to: start.date };
          setRange(current);
          try {
            el.setPointerCapture(start.id);
          } catch {
            /* not supported */
          }
          if (typeof window.requestAnimationFrame === 'function') frame = window.requestAnimationFrame(autoScroll);
        }, SELECT_HOLD_MS);
    };

    const onMove = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      if (mode === 'pending' && Math.hypot(e.clientX - start.x, e.clientY - start.y) > MOVE_TOLERANCE) {
        // A scroll or a sideways swipe: not ours.
        window.clearTimeout(timer);
        mode = 'none';
        start = null;
        return;
      }
      if (mode === 'select') {
        pointerAt = { x: e.clientX, y: e.clientY };
        extendTo(e.clientX, e.clientY);
      }
    };

    const onUp = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return end();
      if (mode === 'select' && current) {
        swallowClick = true;
        const dates = rangeDates(current, handlers.current.today);
        current = null;
        setRange(null);
        end();
        if (dates.length > 0) handlers.current.onSelect(dates);
        return;
      }
      end();
    };

    const onCancel = () => {
      current = null;
      setRange(null);
      end();
    };
    // Once selecting, the finger drags the selection, not the calendar.
    const onTouchMove = (e: TouchEvent) => {
      if (mode === 'select' && e.cancelable) e.preventDefault();
    };
    // A long press shouldn't also count as a tap on the day.
    const onClick = (e: MouseEvent) => {
      if (!swallowClick) return;
      swallowClick = false;
      e.stopPropagation();
      e.preventDefault();
    };
    const onContextMenu = (e: Event) => e.preventDefault();

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onCancel);
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('click', onClick, true);
    el.addEventListener('contextmenu', onContextMenu);
    return () => {
      end();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onCancel);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('click', onClick, true);
      el.removeEventListener('contextmenu', onContextMenu);
    };
  }, [ref]);

  return range;
}
