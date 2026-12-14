import { useId, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { useLongPress } from '../../components/useLongPress';
import { useI18n } from '../../i18n/i18n';
import { splitCount, useTypeOut } from './useTypeOut';

/** What a tip bubble shows, already in the reader's language. */
export interface TipView {
  title: string;
  body: string;
  /** "Because you logged cramps today", or the general line (none in the saved list). */
  why?: string;
  steps?: readonly string[];
  /** When to stop, what to avoid (movement tips always have one). */
  precautions?: string;
  /** "When to get help" (e.g. the low-mood note with 024 and 112), shown with the precautions. */
  careNote?: { id: string; title: string; body: string };
  /** Food tips: "Vegan options: …", "Also vegetarian: …". */
  options?: readonly string[];
  minutes?: number;
  /** Food tips: "Contains: nuts". */
  allergens?: string;
  source: { label: string; url: string };
}

/** The little point under the newest bubble, towards the friend's mouth. */
function Tail() {
  return (
    <svg viewBox="0 0 20 14" className="bubble-tail" aria-hidden="true">
      <path d="M0 0h20L3 14z" fill="currentColor" />
    </svg>
  );
}

/**
 * Text that types out: the typed part shows, the rest keeps its space
 * (invisible), so the bubble never changes size while it types. Screen
 * readers get the whole text at once, and the structure never changes, so
 * the live region announces it only once.
 */
function Typed({ text, count }: { text: string; count: number }) {
  return (
    <>
      <span aria-hidden="true">{text.slice(0, count)}</span>
      <span aria-hidden="true" className="invisible">
        {text.slice(count)}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}

/** A plain line from the friend (the opening line, "can't find my tips"). Types out once. */
export function FriendBubble({
  id,
  text,
  tone,
  tail,
  reduceMotion,
}: {
  id: number;
  text: string;
  tone: string;
  tail?: boolean;
  reduceMotion: boolean;
}) {
  const { count, skip } = useTypeOut(id, text.length, reduceMotion);
  return (
    <div
      className="tip-bubble glass relative w-fit max-w-full rounded-[1.4rem] px-4 py-3 font-semibold"
      style={{ '--tone': tone } as CSSProperties}
      onClick={skip}
    >
      <Typed text={text} count={count} />
      {tail && <Tail />}
    </div>
  );
}

/** Three soft dots while the friend "types". */
export function TypingBubble({ tone, label }: { tone: string; label: string }) {
  return (
    <div className="tip-bubble glass relative flex w-fit gap-1.5 rounded-[1.4rem] px-4 py-4" style={{ '--tone': tone } as CSSProperties} data-testid="typing">
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map((i) => (
        <span key={i} className="typing-dot size-2 rounded-full bg-ink-soft/60" style={{ animationDelay: `${i * 160}ms` }} aria-hidden="true" />
      ))}
      <Tail />
    </div>
  );
}

/**
 * One tip from the friend: title, a sentence or two and why today type out,
 * then the footer appears. Steps fold behind More. Tap to finish typing.
 */
/** Small pink heart in the corner of a saved tip (as on favourite greetings). */
function SavedHeart() {
  return (
    <svg viewBox="-12 -12 24 24" className="absolute -right-1 -top-1 size-5 drop-shadow-sm" aria-hidden="true" data-testid="tip-heart">
      <path d="M 0 8 C -13 0 -10.5 -10 0 -4.5 C 10.5 -10 13 0 0 8 Z" fill="#ff6f9a" stroke="white" strokeWidth={2.5} strokeLinejoin="round" />
    </svg>
  );
}

/** Keeps a press on a link or button inside the bubble from starting a hold. */
const ownPress = { onPointerDown: (e: PointerEvent) => e.stopPropagation() };

export function TipBubble({
  id,
  tipId,
  view,
  tone,
  tail,
  reduceMotion,
  saved = false,
  onToggleSave,
  typeOut = true,
}: {
  id: number;
  /** The tip's content id (for tests and saving). */
  tipId?: string;
  view: TipView;
  tone: string;
  tail?: boolean;
  reduceMotion: boolean;
  saved?: boolean;
  /** Press and hold (or Enter/Space when focused) saves or unsaves. */
  onToggleSave?: () => void;
  /** False shows the text at once (the saved list). */
  typeOut?: boolean;
}) {
  const hintId = useId();
  const { swallowClick, ...hold } = useLongPress(onToggleSave, { haptic: !reduceMotion });
  const onKeyDown = (e: KeyboardEvent) => {
    if (!onToggleSave || e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    onToggleSave();
  };
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [careOpen, setCareOpen] = useState(false);
  const moreId = useId();
  const careId = useId();
  const texts = [view.title, view.body, view.why ?? ''];
  const { count, done, skip } = useTypeOut(id, texts.join('').length, reduceMotion || !typeOut);
  const [title, body, why] = splitCount(texts, count) as [number, number, number];
  const hasCare = !!view.precautions || !!view.careNote;
  const hasMore = !!view.steps?.length || !!view.allergens || !!view.options?.length || hasCare;
  return (
    <article
      className={`tip-bubble glass relative rounded-[1.4rem] px-4 pb-2.5 pt-3 ${
        onToggleSave ? 'touch-manipulation select-none [-webkit-touch-callout:none]' : ''
      } ${saved ? 'ring-2 ring-[#f9a8c8]' : ''}`}
      style={{ '--tone': tone } as CSSProperties}
      {...hold}
      onClick={() => {
        if (swallowClick?.()) return; // the click that ends a hold
        if (!done) skip();
      }}
      tabIndex={onToggleSave ? 0 : undefined}
      onKeyDown={onKeyDown}
      aria-describedby={onToggleSave ? hintId : undefined}
      data-saved={saved || undefined}
      data-testid="tip"
      data-tip-id={tipId}
      data-typing={done ? undefined : true}
    >
      <h3 className="text-base font-extrabold leading-snug">
        <Typed text={view.title} count={title} />
      </h3>
      <p className="mt-1 text-sm leading-snug">
        <Typed text={view.body} count={body} />
      </p>
      {view.why && (
        <p className="mt-1.5 text-xs font-semibold text-ink-soft">
          <Typed text={view.why} count={why} />
        </p>
      )}
      {hasMore && (
        <div id={moreId} hidden={!open} className="mt-2">
          {!!view.steps?.length && (
            <ol className="list-decimal space-y-0.5 pl-5 text-sm leading-snug marker:font-bold marker:text-ink-soft">
              {view.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          )}
          {view.options?.map((o) => (
            <p key={o} className="mt-1.5 text-xs font-semibold text-ink-soft">
              {o}
            </p>
          ))}
          {view.allergens && (
            <p className="mt-1.5 text-xs font-semibold text-ink-soft" data-testid="tip-allergens">
              {view.allergens}
            </p>
          )}
          {hasCare && (
            <div className="mt-2">
              {/* Safety: the last thing in More, folded again behind a calm row with an arrow. */}
              <button
                type="button"
                aria-expanded={careOpen}
                aria-controls={careId}
                {...ownPress}
                onClick={() => setCareOpen((o) => !o)}
                className="tip-care-row flex min-h-9 w-full items-center gap-2 rounded-xl px-2.5 text-left text-xs font-bold text-ink transition"
                data-testid="tip-care-toggle"
              >
                <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" aria-hidden="true">
                  <circle cx={8} cy={8} r={7} className="tip-care-icon" />
                  <path d="M8 4.3v4.4" className="tip-care-mark" strokeWidth={1.8} strokeLinecap="round" />
                  <circle cx={8} cy={11.4} r={1.05} className="tip-care-mark" />
                </svg>
                <span className="flex-1">{t('wellness.safety')}</span>
                <svg viewBox="0 0 12 12" className={`size-3 shrink-0 transition-transform ${careOpen ? 'rotate-90' : ''}`} aria-hidden="true">
                  <path d="M4 2.5 7.5 6 4 9.5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {/* Plain, not the friend's voice: what to watch for and when to get help. */}
              <div
                id={careId}
                hidden={!careOpen}
                className="tip-care anim-unfurl mt-1.5 space-y-1.5 rounded-xl px-2.5 py-2 text-xs"
                data-testid="tip-care"
              >
                {view.precautions && (
                  <p className="font-semibold" data-testid="tip-precautions">
                    {view.precautions}
                  </p>
                )}
                {view.careNote && (
                  <div data-testid="care-note" data-care={view.careNote.id}>
                    <p className="font-extrabold">{view.careNote.title}</p>
                    <p className="mt-0.5 leading-snug">{view.careNote.body}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      <div className={`mt-2 flex min-h-8 items-center justify-between gap-2 ${done ? 'anim-fade-in' : 'invisible'}`} data-testid="tip-footer">
        <a
          href={view.source.url}
          target="_blank"
          rel="noopener noreferrer"
          {...ownPress}
          className="-ml-1 rounded-full px-1 py-1 text-[11px] font-bold text-ink-soft underline decoration-dotted underline-offset-2 hover:text-ink"
          aria-label={t('wellness.source', { name: view.source.label })}
          data-testid="tip-source"
        >
          {view.source.label}
        </a>
        <span className="flex items-center gap-2 text-xs font-bold text-ink-soft">
          {view.minutes !== undefined && <span>{t('wellness.minutes', { minutes: view.minutes })}</span>}
          {hasMore && (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={moreId}
              {...ownPress}
              onClick={() => setOpen((o) => !o)}
              className="min-h-8 rounded-full bg-white/60 px-3 text-ink transition hover:bg-white active:scale-[0.97]"
            >
              {t(open ? 'wellness.less' : 'wellness.more')}
            </button>
          )}
        </span>
      </div>
      {saved && <SavedHeart />}
      {onToggleSave && (
        <span id={hintId} className="sr-only">
          {saved ? `${t('wellness.savedState')} ${t('wellness.holdToUnsave')}` : t('wellness.holdToSave')}
        </span>
      )}
      {tail && <Tail />}
    </article>
  );
}
