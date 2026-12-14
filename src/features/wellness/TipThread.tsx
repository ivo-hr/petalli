import { useEffect, useRef } from 'react';
import { useI18n } from '../../i18n/i18n';
import { CATEGORY_ACCENT } from './categories';
import { Fragment } from 'react';
import { OPENING_ID, type ThreadItem } from './session';
import { FriendBubble, TipBubble, TypingBubble, type TipView } from './TipBubble';

/** The friend's own colour for plain lines (opening, errors). */
const FRIEND_TONE = '#7fcf9a';

/**
 * The chat: the friend's opening line, then one bubble per tap, newest at the
 * bottom with its tail towards the friend. A polite live region, so screen
 * readers announce each new tip.
 */
export function TipThread({
  items,
  name,
  viewFor,
  reduceMotion,
  savedIds,
  onToggleSave,
}: {
  items: readonly ThreadItem[];
  name: string;
  reduceMotion: boolean;
  savedIds: ReadonlySet<string>;
  onToggleSave: (tipId: string) => void;
  /** The bubble content for a tip item. */
  viewFor: (item: Extract<ThreadItem, { kind: 'tip' }>) => TipView;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const last = items.at(-1);

  const innerRef = useRef<HTMLDivElement>(null);
  const toBottom = (smooth: boolean) => {
    const el = ref.current;
    if (el && typeof el.scrollTo === 'function') el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reduceMotion ? 'smooth' : 'auto' });
  };

  // Keep the newest bubble in view (instantly when motion is reduced).
  useEffect(() => {
    if (last) toBottom(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last?.id, last?.kind, reduceMotion]);

  // When the chat grows in place (a care card appears, a tip opens with More),
  // stay at the bottom if that's where the reader was, so nothing hides behind the friend.
  const atBottom = useRef(true);
  useEffect(() => {
    const el = ref.current;
    const inner = innerRef.current;
    if (!el || !inner || typeof ResizeObserver === 'undefined') return;
    const onScroll = () => (atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48);
    el.addEventListener('scroll', onScroll, { passive: true });
    const ro = new ResizeObserver(() => {
      if (atBottom.current) toBottom(false);
    });
    ro.observe(inner);
    return () => {
      el.removeEventListener('scroll', onScroll);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={ref}
      role="log"
      aria-live="polite"
      aria-label={t('wellness.thread', { name })}
      className="wellness-thread flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-1 pt-3"
      data-testid="thread"
    >
      <div ref={innerRef} className="wellness-thread-inner flex min-h-full shrink-0 flex-col gap-4">
      {/* Pushes a short chat down next to the friend; a long one still scrolls from the top. */}
      <div className="-mb-4 mt-auto" aria-hidden="true" />
      {/* What these tips are, and that choosing them never leaves the phone. */}
      <p className="flex items-start gap-1.5 px-1 text-[11px] font-semibold leading-snug text-ink-soft" data-testid="wellness-disclaimer">
        <svg viewBox="0 0 16 16" className="mt-px size-3.5 shrink-0" aria-hidden="true">
          <circle cx={8} cy={8} r={6.8} fill="none" stroke="currentColor" strokeWidth={1.4} />
          <circle cx={8} cy={4.9} r={0.95} fill="currentColor" />
          <path d="M8 7.2v4.3" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
        </svg>
        <span className="min-w-0 flex-1 text-justify hyphens-auto">{t('wellness.disclaimer')}</span>
      </p>
      <FriendBubble id={OPENING_ID} text={t('wellness.opening')} tone={FRIEND_TONE} tail={!last} reduceMotion={reduceMotion} />
      {items.map((item) => {
        const tail = item === last;
        const tone = CATEGORY_ACCENT[item.category];
        if (item.kind === 'typing') return <TypingBubble key={item.id} tone={tone} label={t('wellness.typing', { name })} />;
        if (item.kind === 'error')
          return (
            <FriendBubble key={item.id} id={item.id} text={t('wellness.loadError')} tone={FRIEND_TONE} tail={tail} reduceMotion={reduceMotion} />
          );
        return (
          <Fragment key={item.id}>
            <TipBubble
              id={item.id}
              tipId={item.tipId}
              view={viewFor(item)}
              tone={tone}
              tail={tail}
              reduceMotion={reduceMotion}
              saved={savedIds.has(item.tipId)}
              onToggleSave={() => onToggleSave(item.tipId)}
            />
          </Fragment>
        );
      })}
      </div>
    </div>
  );
}
