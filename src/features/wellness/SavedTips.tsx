import { useRef } from 'react';
import { GhostButton } from '../../components/ui';
import { useBackToClose } from '../../components/useBackToClose';
import { useSwipeToClose } from '../../components/gestures';
import type { MascotLook, SavedTip } from '../../domain/types';
import { useI18n } from '../../i18n/i18n';
import { MascotAvatar } from '../mascot/Mascot';
import { CATEGORY_ACCENT, CATEGORY_ICON, TIP_CATEGORIES, categoryLabel } from './categories';
import { TipBubble } from './TipBubble';
import { tipView, useWellnessContent } from './useWellnessContent';

/** Top-right speech bubble with a heart and how many tips are saved (heart only at zero). */
export function SavedTipsButton({ count, onClick }: { count: number; onClick: () => void }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={count ? t('wellness.savedCount', { count }) : t('wellness.saved')}
      className="relative grid size-12 shrink-0 place-items-center rounded-full transition active:scale-[0.95]"
      data-testid="saved-tips-button"
    >
      <svg viewBox="0 0 48 44" className="size-12 drop-shadow-sm" aria-hidden="true">
        <path
          d="M24 3c11.6 0 21 7.6 21 17s-9.4 17-21 17c-2.3 0-4.5-.3-6.5-.8L7 41l2.6-9.2C5.5 28.7 3 24.6 3 20 3 10.6 12.4 3 24 3z"
          className="fill-white/85 stroke-ink/10"
          strokeWidth={1.5}
        />
        <path d="M24 28c-5-3.3-7.4-5.8-7.4-8.6 0-2.2 1.7-3.9 3.8-3.9 1.6 0 2.8.9 3.6 2.3.8-1.4 2-2.3 3.6-2.3 2.1 0 3.8 1.7 3.8 3.9 0 2.8-2.4 5.3-7.4 8.6z" fill="#f78fb3" />
      </svg>
      {count > 0 && (
        <span
          className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#c2185b] px-1 text-[11px] font-extrabold text-white"
          aria-hidden="true"
          data-testid="saved-count"
        >
          {count}
        </span>
      )}
    </button>
  );
}

/**
 * Saved tips, grouped by category in button order, newest first. The text
 * always comes from the current content; withdrawn tips are hidden with a
 * short note. Hold a tip to unsave it (with undo).
 */
export function SavedTipsSheet({
  saved,
  look,
  reduceMotion,
  onToggleSave,
  onClose,
}: {
  saved: readonly SavedTip[];
  look: MascotLook;
  reduceMotion: boolean;
  onToggleSave: (tipId: string) => void;
  onClose: () => void;
}) {
  const { t, locale, intlLocale } = useI18n();
  const content = useWellnessContent();
  const dialogRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  useBackToClose(true, onClose);
  useSwipeToClose(dialogRef, onClose, scrollRef);

  const retired = new Set(content?.retiredTipIds ?? []);
  const byId = new Map((content?.tips ?? []).map((tip) => [tip.id, tip]));
  const shown = content ? saved.filter((s) => byId.has(s.tipId) && !retired.has(s.tipId)) : [];
  const hidden = content ? saved.length - shown.length : 0;
  const groups = TIP_CATEGORIES.map((c) => ({ c, tips: shown.filter((s) => byId.get(s.tipId)!.category === c) })).filter(
    (g) => g.tips.length,
  );

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center" role="presentation">
      <div className="absolute inset-0 bg-ink/20 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="saved-tips-title"
        className="glass glass-strong relative z-10 m-0 flex max-h-[88dvh] w-full max-w-lg flex-col rounded-b-none sm:m-4 sm:rounded-b-[var(--radius-glass)]"
      >
        <div className="flex items-start justify-between gap-4 px-6 pb-3 pt-4">
          <div>
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-ink/15 sm:hidden" aria-hidden="true" />
            <h2 id="saved-tips-title" className="text-xl font-extrabold">
              {t('wellness.saved')}
            </h2>
          </div>
          <GhostButton onClick={onClose} className="-mr-2 mt-3">
            {t('wellness.close')}
          </GhostButton>
        </div>
        <div ref={scrollRef} className="overflow-y-auto overscroll-contain px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {content && groups.length === 0 && (
            <div className="flex items-center gap-3 rounded-2xl bg-mint/60 p-4" data-testid="saved-empty">
              <span className="shrink-0 rounded-full bg-white/80">
                <MascotAvatar look={look} size={44} />
              </span>
              <p className="font-semibold text-ink-soft">{t('wellness.savedEmpty')}</p>
            </div>
          )}
          {groups.map(({ c, tips }) => (
            <section key={c} className="mb-5" aria-labelledby={`saved-${c}`} data-testid={`saved-group-${c}`}>
              <h3 id={`saved-${c}`} className="mb-2 flex items-center gap-2 px-1 text-sm font-extrabold">
                <svg
                  viewBox="0 0 24 24"
                  className="size-5"
                  fill="currentColor"
                  style={{ color: `color-mix(in oklab, ${CATEGORY_ACCENT[c]} 55%, var(--color-ink))` }}
                  aria-hidden="true"
                >
                  {CATEGORY_ICON[c]}
                </svg>
                {t(categoryLabel(c))}
                <span className="font-bold text-ink-soft">· {tips.length}</span>
              </h3>
              <div className="flex flex-col gap-3">
                {tips.map((s) => (
                  <TipBubble
                    key={s.tipId}
                    id={-1}
                    tipId={s.tipId}
                    view={{ ...tipView(content!, byId.get(s.tipId)!, undefined, locale, intlLocale, t), why: undefined }}
                    tone={CATEGORY_ACCENT[c]}
                    reduceMotion={reduceMotion}
                    typeOut={false}
                    saved
                    onToggleSave={() => onToggleSave(s.tipId)}
                  />
                ))}
              </div>
            </section>
          ))}
          {hidden > 0 && (
            <p className="mt-1 px-1 text-xs font-semibold text-ink-soft" data-testid="saved-retired">
              {hidden === 1 ? t('wellness.retired1') : t('wellness.retiredMany', { count: hidden })}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
