import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { GhostButton, PrimaryButton } from '../../components/ui';
import type { MascotLook } from '../../domain/types';
import { useI18n } from '../../i18n/i18n';
import { MascotAvatar, MascotBust } from '../mascot/Mascot';
import { holeFor, placeNarrator, useTarget } from './spotlight';
import type { TourGesture, TourStep } from './steps';

/** The big friend's width (px); the bust is 0.9 × as tall. */
const FRIEND_W = 132;

/** A soft dot on the spotlight showing the gesture (hidden from screen readers). */
function GestureHint({ gesture, x, y }: { gesture: TourGesture; x: number; y: number }) {
  return <span className={`tour-hint tour-hint-${gesture}`} style={{ left: x, top: y }} aria-hidden="true" data-testid="tour-hint" />;
}

/**
 * The guided tour: a dim layer with a rounded spotlight on the real
 * interface, and the user's own garden friend explaining it in a bubble.
 * It never changes data: taps on the dim area and on the spotlight do
 * nothing; only Back, Next/Done and Skip act.
 */
export function Tour({
  step,
  index,
  total,
  name,
  look,
  reduceMotion,
  onBack,
  onNext,
  onSkip,
}: {
  step: TourStep;
  index: number;
  total: number;
  name: string;
  look: MascotLook;
  reduceMotion: boolean;
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
}) {
  const { t } = useI18n();
  const target = useTarget(step.id, step.target, step.fallbackTarget, reduceMotion);
  const usingFallback = target.which === 'fallback' || target.which === 'none';
  const bodyKey = usingFallback && step.target && step.fallbackBodyKey ? step.fallbackBodyKey : step.bodyKey;
  const last = index === total - 1;

  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const hole = target.rect ? holeFor(target.rect, vp.w, vp.h) : null;

  // How tall the narrator is with the big friend (measured; a guess until then).
  const narratorRef = useRef<HTMLDivElement>(null);
  const [fullHeight, setFullHeight] = useState(320);
  const { place, compact } = placeNarrator(hole, vp.h, fullHeight);
  // Re-measured on every render while the big friend shows (text and fonts settle late):
  // its height plus the edge offset and a small gap.
  useLayoutEffect(() => {
    const el = narratorRef.current;
    if (!el || compact) return;
    const h = el.offsetHeight + 20;
    if (Math.abs(h - fullHeight) > 1) setFullHeight(h);
  });

  // Focus: into the bubble on every step, trapped there.
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    dialogRef.current?.querySelector<HTMLElement>('[data-testid="tour-next"]')?.focus({ preventScroll: true });
  }, [step.id]);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onSkip();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onBack();
    } else if (e.key === 'Tab') {
      const focusable = [...(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? [])];
      if (!focusable.length) return;
      const i = focusable.indexOf(document.activeElement as HTMLElement);
      const to = e.shiftKey ? (i <= 0 ? focusable.length - 1 : i - 1) : i === focusable.length - 1 ? 0 : i + 1;
      e.preventDefault();
      focusable[to]!.focus();
    }
  };

  const holeStyle: CSSProperties | undefined = hole
    ? { top: hole.top, left: hole.left, width: hole.width, height: hole.height, transition: reduceMotion ? 'none' : undefined }
    : undefined;
  const showHint = !!hole && !!step.gesture && target.which === 'target';

  const bubble = (
    <div className="tour-bubble relative rounded-[1.4rem] px-4 pb-3 pt-3.5" data-place={place}>
      <div className="flex items-start gap-3">
        {compact && (
          <span className="shrink-0 rounded-full bg-mint/70">
            <MascotAvatar look={look} size={44} mood="happy" />
          </span>
        )}
        <div className="min-w-0 flex-1" aria-live="polite" aria-atomic="true" data-testid="tour-text">
          <h2 className="text-base font-extrabold leading-snug">{t(step.titleKey, { name })}</h2>
          <p className="mt-1 text-sm leading-snug">{t(bodyKey, { name })}</p>
          {step.gesture && target.which === 'target' && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-mint/70 px-2.5 py-0.5 text-xs font-bold text-ink-soft">
              <span className="size-2 rounded-full bg-leaf-deep" aria-hidden="true" />
              {t(`tour.hint.${step.gesture}`)}
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <button type="button" onClick={onSkip} className="rounded-full px-2 py-2 text-xs font-bold text-ink-soft underline underline-offset-2">
          {t('tour.skip')}
        </button>
        <div className="flex items-center gap-1.5">
          <GhostButton onClick={onBack} disabled={index === 0} className="px-3 py-2 text-sm disabled:opacity-40">
            {t('tour.back')}
          </GhostButton>
          <PrimaryButton onClick={onNext} className="px-4 py-2 text-sm" data-testid="tour-next">
            {t(last ? 'tour.done' : 'tour.next')}
          </PrimaryButton>
        </div>
      </div>
      <p className="sr-only" data-testid="tour-progress">{t('tour.progress', { n: index + 1, total })}</p>
      <div className="mt-2 flex justify-center gap-1.5" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-1.5 rounded-full transition-all ${i === index ? 'w-4 bg-leaf-deep' : 'w-1.5 bg-ink/20'}`} />
        ))}
      </div>
    </div>
  );

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('tour.label')}
      className="tour fixed inset-0 z-[60]"
      onKeyDown={onKeyDown}
      data-testid="tour"
      data-step={step.id}
      data-spot={target.which}
      data-target={target.which === 'target' ? step.target : target.which === 'fallback' ? step.fallbackTarget : undefined}
    >
      {/* Catches every tap outside the bubble: the tour only points. */}
      <div className={`absolute inset-0 ${hole ? '' : 'tour-dim'}`} aria-hidden="true" data-testid="tour-blocker" />
      {hole && <div className="tour-hole" style={holeStyle} aria-hidden="true" data-testid="tour-hole" />}
      {showHint && <GestureHint gesture={step.gesture!} x={hole!.left + hole!.width / 2} y={hole!.top + hole!.height / 2} />}
      <div
        ref={narratorRef}
        className={`fixed inset-x-0 mx-auto flex w-full max-w-lg flex-col gap-1 px-4 ${
          place === 'top' ? 'top-[max(0.75rem,env(safe-area-inset-top))] flex-col-reverse' : 'bottom-[max(0.75rem,env(safe-area-inset-bottom))]'
        }`}
        data-testid="tour-narrator"
        data-place={place}
        data-compact={compact || undefined}
      >
        {bubble}
        {!compact && (
          <div className="-ml-2 pointer-events-none" aria-hidden="true" style={{ width: FRIEND_W, height: FRIEND_W * 0.9 }}>
            <MascotBust look={look} mood="idle" className="size-full" />
          </div>
        )}
      </div>
    </div>
  );
}
