import type { ReactNode } from 'react';
import { TIP_CATEGORIES, type TipCategory } from '../../domain/wellness/types';
import type { MessageKey } from '../../i18n/en';

export { TIP_CATEGORIES, type TipCategory };

/** Soft accent per category; the matching tip bubbles are tinted with it. */
export const CATEGORY_ACCENT: Record<TipCategory, string> = {
  food: '#fb9f63',
  move: '#5fbf7e',
  comfort: '#b49af0',
  calm: '#6fb2f0',
};

export const categoryLabel = (c: TipCategory): MessageKey => `wellness.cat.${c}`;

/** Inline icons on a 24-unit grid, in the bottom bar's style. */
export const CATEGORY_ICON: Record<TipCategory, ReactNode> = {
  // A steaming bowl.
  food: (
    <g>
      <path d="M3 11.5h18a9 8 0 0 1-18 0z" />
      <path d="M8 4.5c-1 1.2 1 2 0 3.4M12 3.5c-1 1.2 1 2 0 3.4M16 4.5c-1 1.2 1 2 0 3.4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
    </g>
  ),
  // A little figure out for a walk.
  move: (
    <g fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx={13.5} cy={4.2} r={1.9} fill="currentColor" stroke="none" />
      <path d="M12.6 8.2l-2.4 5.4 3.4 2.9.4 5M10.2 13.6L8.4 21M12.6 8.2l3.2 3.4 3 .6M12.6 8.2l-3.4 1.6-1.6 3" />
    </g>
  ),
  // A hot-water bottle with a heart.
  comfort: (
    <g>
      <path d="M9.5 2.5h5v3h1.2A3.3 3.3 0 0 1 19 8.8v9.4a3.3 3.3 0 0 1-3.3 3.3H8.3A3.3 3.3 0 0 1 5 18.2V8.8a3.3 3.3 0 0 1 3.3-3.3h1.2z" />
      <path d="M12 17.2c-2.3-1.5-3.3-2.6-3.3-3.8 0-1 .8-1.7 1.7-1.7.7 0 1.2.4 1.6 1 .4-.6.9-1 1.6-1 .9 0 1.7.7 1.7 1.7 0 1.2-1 2.3-3.3 3.8z" fill="white" />
    </g>
  ),
  // Breezy swirls: breathe in, breathe out.
  calm: (
    <g fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
      <path d="M3 9h11.5a3 3 0 1 0-3-3" />
      <path d="M3 15h14.5a3 3 0 1 1-3 3" />
      <path d="M3 12h7" />
    </g>
  ),
};
