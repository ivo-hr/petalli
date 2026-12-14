import { useEffect, useState } from 'react';
import type { WellnessContext } from '../../domain/wellness/context';
import { foodDetails } from '../../domain/wellness/derive';
import { pickTip, type Reason } from '../../domain/wellness/pick';
import type { TipCategory, WellnessContent, WellnessTip } from '../../domain/wellness/types';
import type { Locale } from '../../domain/types';
import type { Translate } from '../../i18n/i18n';
import type { Picked } from './session';
import type { TipView } from './TipBubble';

/**
 * The tips database ships as its own chunk, loaded the first time the
 * Wellness screen opens (precached for offline like every built file). A
 * failed load is forgotten, so the next tap tries again.
 */
let loading: Promise<WellnessContent> | null = null;
let loaded: WellnessContent | null = null;

export function loadWellnessContent(): Promise<WellnessContent> {
  loading ??= import('../../domain/wellness/content').then(
    (m) => (loaded = m.content),
    (e: unknown) => {
      loading = null;
      throw e;
    },
  );
  return loading;
}

/** The content once loaded (starts loading on first use). */
export function useWellnessContent(): WellnessContent | null {
  const [content, setContent] = useState(loaded);
  useEffect(() => {
    if (content) return;
    let live = true;
    loadWellnessContent().then(
      (c) => live && setContent(c),
      () => {}, // a tap will retry and show the error bubble
    );
    return () => void (live = false);
  }, [content]);
  return content;
}

/**
 * Picks the next tip with the engine (symptoms, mood and energy first, then
 * the phase, then freshness). Throws if nothing fits, so the chat shows the
 * "can't find my tips" bubble.
 */
export async function pickNext(category: TipCategory, ctx: WellnessContext, shown: readonly string[]): Promise<Picked> {
  const got = pickTip(await loadWellnessContent(), category, ctx, shown);
  if (!got) throw new Error(`no tip allowed for ${category}`);
  return { tipId: got.tip.id, reason: got.reason, careNote: got.careNote };
}

/** The "why today" line: what was logged, the estimated phase, or a general line. */
export function whyLine(reason: Reason | undefined, t: Translate): string {
  if (!reason || reason.kind === 'general') return t('wellness.why.general');
  if (reason.kind === 'phase') return t(`wellness.why.phase.${reason.phase}`);
  const what =
    reason.kind === 'symptom'
      ? t(`wellness.what.${reason.symptom}`)
      : reason.kind === 'mood'
        ? t(`wellness.what.mood.${reason.mood}`)
        : t(`wellness.what.energy.${reason.energy}`);
  return t(reason.when === 'today' ? 'wellness.why.today' : 'wellness.why.recent', { what });
}

/** A tip as its bubble shows it, in the reader's language. */
export function tipView(
  content: WellnessContent,
  tip: WellnessTip,
  reason: Reason | undefined,
  locale: Locale,
  intlLocale: string,
  t: Translate,
): TipView {
  const text = tip.text[locale];
  const list = (items: string[]) => new Intl.ListFormat(intlLocale, { type: 'conjunction' }).format(items);
  const source = content.sources.find((s) => s.id === tip.sourceIds[0])!;
  let allergens: string | undefined;
  let options: string[] | undefined;
  if (tip.category === 'food') {
    const d = foodDetails(content, tip);
    if (d.allergens.length) allergens = t('wellness.contains', { list: list(d.allergens.map((a) => t(`allergen.${a}`))) });
    const vegetarianOnly = d.vegetarian.filter((f) => f.diet === 'vegetarian');
    options = [
      t('wellness.vegan', { list: list(d.vegan.map((f) => f.name[locale])) }),
      ...(vegetarianOnly.length ? [t('wellness.vegetarian', { list: list(vegetarianOnly.map((f) => f.name[locale])) })] : []),
    ];
  }
  return {
    title: text.title,
    body: text.body,
    why: whyLine(reason, t),
    steps: text.steps,
    precautions: text.precautions,
    options,
    minutes: tip.durationMinutes,
    allergens,
    source: { label: source.shortName, url: source.urlByLocale?.[locale] ?? source.url },
  };
}
