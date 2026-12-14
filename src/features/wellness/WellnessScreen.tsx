import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Preferences } from '../../domain/types';
import { useI18n } from '../../i18n/i18n';
import { BUST_ASPECT, MascotBust, useCheer } from '../mascot/Mascot';
import { mascotName } from '../mascot/greeting';
import { SavedTipsButton, SavedTipsSheet } from './SavedTips';
import { askForTip, prefersReducedMotion, shownTipIds, useSpeaking, useThread } from './session';
import { TipButtons } from './TipButtons';
import { TipThread } from './TipThread';
import { pickNext, tipView, useWellnessContent } from './useWellnessContent';
import { buildWellnessContext } from '../../domain/wellness/context';
import type { IsoDate } from '../../domain/dates';
import { useSavedTips, type CycleData } from '../../hooks/data';
import { repo } from '../../db/repositories';
import { showToast, showUndo } from '../../components/Toast';

/**
 * Wellness: the garden friend, big in the bottom-left corner, gives one tip
 * per tap as chat bubbles. Four buttons, nothing to type. The screen fills the
 * viewport and only the chat scrolls, so the buttons and the friend stay put.
 */
export function WellnessScreen({ prefs, data, today }: { prefs: Preferences; data: CycleData; today: IsoDate }) {
  const { t, locale, intlLocale } = useI18n();
  const content = useWellnessContent();
  // What the engine knows: today's log (or the two days before) and the estimated phase.
  const context = useMemo(() => buildWellnessContext(data.input.logs, today, data.model.current), [data, today]);
  const contextRef = useRef(context);
  contextRef.current = context;
  const items = useThread();
  const name = mascotName(prefs.mascot, t);
  const reduceMotion = prefersReducedMotion(prefs.reducedMotion);
  // Talking while "typing" and while a bubble types out; a happy bounce once it's said.
  const speaking = useSpeaking();
  const [said, setSaid] = useState(0);
  const wasSpeaking = useRef(speaking);
  useEffect(() => {
    if (wasSpeaking.current && !speaking) setSaid((n) => n + 1);
    wasSpeaking.current = speaking;
  }, [speaking]);
  // Saving: the friend cheers too.
  const [saves, setSaves] = useState(0);
  const saveCheer = useCheer(saves, 1400);
  const cheer = useCheer(said, 1400) || saveCheer;
  const saved = useSavedTips();
  const savedIds = useMemo(() => new Set((saved ?? []).map((s) => s.tipId)), [saved]);
  const toggleSave = async (tipId: string) => {
    if (savedIds.has(tipId)) {
      const removed = await repo.unsaveTip(tipId);
      if (removed) showUndo(t('wellness.unsavedToast'), () => void repo.saveTip(removed.tipId, removed.savedAt));
    } else {
      await repo.saveTip(tipId);
      setSaves((n) => n + 1);
      showToast(t('wellness.savedToast'));
    }
  };
  // The count leaves out tips a later release withdrew (or no longer has).
  const visibleSaved = useMemo(() => {
    if (!saved || !content) return saved ?? [];
    const live = new Set(content.tips.map((tip) => tip.id));
    const retired = new Set(content.retiredTipIds);
    return saved.filter((s) => live.has(s.tipId) && !retired.has(s.tipId));
  }, [saved, content]);
  const [savedOpen, setSavedOpen] = useState(false);

  // Fill from where the screen starts to the bottom of the viewport.
  const rootRef = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    const measure = () => {
      const el = rootRef.current;
      if (el) setTop(Math.max(0, el.getBoundingClientRect().top + window.scrollY));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  return (
    <div
      ref={rootRef}
      className="wellness relative -mb-32 flex flex-col"
      style={{ height: `calc(100dvh - ${top}px)`, '--bust-aspect': BUST_ASPECT } as CSSProperties}
      data-testid="wellness"
    >
      <div className="flex items-center justify-between gap-3 pb-2 pl-1">
        <h2 className="text-2xl font-extrabold">{t('wellness.title')}</h2>
        <SavedTipsButton count={visibleSaved.length} onClick={() => setSavedOpen(true)} />
      </div>
      <TipButtons busy={items.some((i) => i.kind === 'typing')} onPick={(c) => void askForTip(c, () => pickNext(c, contextRef.current, shownTipIds()), reduceMotion)} />
      <TipThread
        items={items}
        name={name}
        reduceMotion={reduceMotion}
        savedIds={savedIds}
        onToggleSave={(id) => void toggleSave(id)}
        viewFor={(item) => ({
          ...tipView(content!, content!.tips.find((tip) => tip.id === item.tipId)!, item.reason, locale, intlLocale, t),
          careNote: item.careNote
            ? { id: item.careNote, title: t(`care.${item.careNote}.title`), body: t(`care.${item.careNote}.body`) }
            : undefined,
        })} />
      <div className="wellness-friend pointer-events-none absolute" aria-hidden="true">
        <MascotBust
          look={prefs.mascot}
          mood={cheer && !speaking ? 'happy' : 'idle'}
          talking={speaking && !reduceMotion}
          className="size-full"
        />
      </div>
      {savedOpen && (
        <SavedTipsSheet
          saved={saved ?? []}
          look={prefs.mascot}
          reduceMotion={reduceMotion}
          onToggleSave={(id) => void toggleSave(id)}
          onClose={() => setSavedOpen(false)}
        />
      )}
    </div>
  );
}
