import { useSyncExternalStore } from 'react';
import type { Reason } from '../../domain/wellness/pick';
import type { CareNoteId, TipCategory } from '../../domain/wellness/types';

/**
 * The Wellness chat lives for the session: it survives switching tabs but is
 * never stored. A tiny module-level store, so the screen can unmount freely.
 */
export type ThreadItem =
  | { id: number; kind: 'typing'; category: TipCategory }
  /** A tip, and the "when to get help" card that follows it, if any. */
  | { id: number; kind: 'tip'; category: TipCategory; tipId: string; reason?: Reason; careNote?: CareNoteId }
  | { id: number; kind: 'error'; category: TipCategory };

/** Oldest bubbles drop off past this many. */
export const THREAD_CAP = 30;
/** How long the friend "types" before a tip (skipped with reduced motion). */
export const TYPING_MS = 600;

/** The opening line's id, for type-out bookkeeping. */
export const OPENING_ID = 0;

let items: readonly ThreadItem[] = [];
let nextId = 1;
/** Bubbles that have finished typing out (each types out once per session). */
const typedOut = new Set<number>();
/** The bubble typing out right now, if any, and how to finish it at once. */
let typingOutId: number | null = null;
let finishTypingOut: (() => void) | null = null;
const listeners = new Set<() => void>();
const notify = () => {
  for (const l of listeners) l();
};

function set(next: readonly ThreadItem[]) {
  items = next.length > THREAD_CAP ? next.slice(next.length - THREAD_CAP) : next;
  notify();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useThread(): readonly ThreadItem[] {
  return useSyncExternalStore(subscribe, () => items);
}

export const isTyping = () => items.some((i) => i.kind === 'typing');

/** Has this bubble already typed out? (Then it shows in full straight away.) */
export const hasTypedOut = (id: number) => typedOut.has(id);

/** A bubble starts typing out (with a way to finish it at once) or finishes. */
export function setTypingOut(id: number, typing: boolean, finish?: () => void) {
  if (typing) {
    typingOutId = id;
    finishTypingOut = finish ?? null;
  } else {
    typedOut.add(id);
    if (typingOutId === id) {
      typingOutId = null;
      finishTypingOut = null;
    }
  }
  notify();
}

/** The friend is talking: "typing" dots, or a bubble typing out. */
export const isSpeaking = () => isTyping() || typingOutId !== null;

export function useSpeaking(): boolean {
  return useSyncExternalStore(subscribe, isSpeaking);
}

export { prefersReducedMotion } from '../../hooks/motion';

const wait = (ms: number) => new Promise<void>((r) => (ms > 0 ? window.setTimeout(r, ms) : r()));

/**
 * Adds a tip for `category` under the last bubble: a typing bubble first,
 * then the tip `pick` chose (or an error bubble if it failed). Ignored while
 * the typing dots show; a bubble still typing out is finished at once.
 */
/** What a pick returns: the tip to show and its care note. */
export interface Picked {
  tipId: string;
  /** Why it was picked, for the "why today" line. */
  reason?: Reason;
  careNote?: CareNoteId;
}

export async function askForTip(
  category: TipCategory,
  pick: () => Promise<Picked>,
  reduceMotion: boolean,
): Promise<void> {
  // Still on the typing dots: one tip at a time. Mid-sentence: finish it now.
  if (isTyping()) return;
  finishTypingOut?.();
  const id = nextId++;
  set([...items, { id, kind: 'typing', category }]);
  let next: ThreadItem;
  try {
    const [picked] = await Promise.all([pick(), wait(reduceMotion ? 0 : TYPING_MS)]);
    next = { id, kind: 'tip', category, ...picked };
  } catch {
    next = { id, kind: 'error', category };
  }
  set(items.map((i) => (i.id === id ? next : i)));
}

/** Tip ids already shown in this conversation (for freshness). */
export const shownTipIds = (): string[] =>
  items.flatMap((i) => (i.kind === 'tip' ? [i.tipId] : []));

/** Tests only. */
export function resetThread() {
  nextId = 1;
  typedOut.clear();
  typingOutId = null;
  finishTypingOut = null;
  set([]);
}
