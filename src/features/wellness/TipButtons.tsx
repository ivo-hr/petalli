import type { CSSProperties } from 'react';
import { useI18n } from '../../i18n/i18n';
import { CATEGORY_ACCENT, CATEGORY_ICON, TIP_CATEGORIES, categoryLabel, type TipCategory } from './categories';

/** The four kinds of tip, in one row. The only way to ask for one: nothing to type. */
export function TipButtons({ busy, onPick }: { busy: boolean; onPick: (c: TipCategory) => void }) {
  const { t } = useI18n();
  return (
    <div role="group" data-tour="wellness-buttons" aria-label={t('wellness.buttons')} aria-busy={busy || undefined} className="grid grid-cols-4 gap-1.5">
      {TIP_CATEGORIES.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => !busy && onPick(c)}
          className="chip toned puffy flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl border px-1 py-1.5 text-[12px] font-extrabold leading-tight transition active:scale-[0.97]"
          style={{ '--tone': CATEGORY_ACCENT[c] } as CSSProperties}
          data-category={c}
        >
          <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="currentColor" style={{ color: `color-mix(in oklab, ${CATEGORY_ACCENT[c]} 55%, var(--color-ink))` }} aria-hidden="true">
            {CATEGORY_ICON[c]}
          </svg>
          <span className="max-w-full truncate">{t(categoryLabel(c))}</span>
        </button>
      ))}
    </div>
  );
}
