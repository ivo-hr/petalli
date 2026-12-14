import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale } from '../domain/types';
import { detectLocale } from '../db/repositories';
import { useCycleData, useMotionPreference, usePrefs, useThemePreference, useToday } from '../hooks/data';
import { I18nProvider, useI18n } from '../i18n/i18n';
import { CalendarScreen } from '../features/calendar/CalendarScreen';
import { InsightsScreen } from '../features/insights/InsightsScreen';
import { Onboarding } from '../features/onboarding/Onboarding';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { TodayScreen } from '../features/today/TodayScreen';
import { WellnessScreen } from '../features/wellness/WellnessScreen';
import { BottomNav } from './BottomNav';
import { ROUTES, useRoute, type Route } from './router';
import { useSwipeNavigation } from '../components/gestures';
import { Toaster } from '../components/Toast';
import { UpdatePrompt } from './UpdatePrompt';
import { initCloud } from '../sync/cloud';
import { hopMascot } from '../features/mascot/hop';
import { useNotifications } from '../notify/useNotifications';
import { Tour } from '../features/tour/Tour';
import { TOUR_VERSION } from '../features/tour/steps';
import { startTour, useTour } from '../features/tour/useTour';
import { TourHelpButton } from '../features/tour/TourHelpButton';
import { isToastShowing, showToast } from '../components/Toast';
import { mascotName } from '../features/mascot/greeting';
import { prefersReducedMotion } from '../hooks/motion';
import { repo } from '../db/repositories';

export function App() {
  const prefs = usePrefs();
  const [draftLocale, setDraftLocale] = useState<Locale>(() => detectLocale());
  useMotionPreference(prefs?.reducedMotion);
  useThemePreference(prefs?.theme);
  useEffect(() => {
    void initCloud(); // no-op unless cloud sync was turned on
  }, []);

  if (prefs === undefined) return null; // first IndexedDB read, a few ms

  if (prefs === null || !prefs.onboarded) {
    return (
      <I18nProvider locale={draftLocale}>
        <Onboarding onLocaleChange={setDraftLocale} />
        <Toaster />
        <UpdatePrompt />
      </I18nProvider>
    );
  }

  return (
    <I18nProvider locale={prefs.locale}>
      <Shell prefs={prefs} />
      <Toaster />
      <UpdatePrompt />
    </I18nProvider>
  );
}

function Shell({ prefs }: { prefs: NonNullable<ReturnType<typeof usePrefs>> }) {
  const { t, locale } = useI18n();
  const [route, navigate] = useRoute();
  const today = useToday();
  const data = useCycleData(today);
  useNotifications(data, prefs, today);
  // Swipe sideways between sections, in the bottom bar's order.
  const mainRef = useRef<HTMLElement>(null);
  const [slide, setSlide] = useState<{ route: Route; dir: 1 | -1 } | null>(null);
  useSwipeNavigation(mainRef, ROUTES, route, (to, dir) => {
    setSlide({ route: to, dir });
    navigate(to);
  });
  const slideClass = slide?.route === route ? (slide.dir === 1 ? 'anim-slide-from-right' : 'anim-slide-from-left') : '';

  // The guided tour: finishing or skipping both count as seen (here and, through sync, everywhere).
  const tour = useTour({ route, navigate, onEnd: useCallback(() => void repo.markTourSeen(TOUR_VERSION), []) });

  // First time in the main app after onboarding (tourSeen 0): the tour starts by itself, once,
  // after a short pause so the flower has appeared.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (prefs.tourSeen !== 0 || autoStarted.current || !data) return;
    const id = window.setTimeout(() => {
      autoStarted.current = true;
      if (window.location.pathname !== '/') navigate('/');
      startTour();
    }, 600);
    return () => window.clearTimeout(id);
  }, [prefs.tourSeen, data, navigate]);

  // People who had Petalli before the tour (or restored a garden): offer it once with a toast,
  // never start it by themselves. Showing the offer counts as seen; "?" can always replay it.
  const offered = useRef(false);
  useEffect(() => {
    const seen = prefs.tourSeen;
    if (offered.current || seen === 0 || (seen !== undefined && seen >= TOUR_VERSION)) return;
    let id = 0;
    const offer = () => {
      // Never push away another toast (an Undo, say): wait for it to go.
      if (isToastShowing()) return void (id = window.setTimeout(offer, 2000));
      offered.current = true;
      showToast(t('tour.offer'), { action: { label: 'tour.offerAction', run: startTour }, duration: 10_000 });
      void repo.markTourSeen(TOUR_VERSION);
    };
    id = window.setTimeout(offer, 1500);
    return () => window.clearTimeout(id);
  }, [prefs.tourSeen, t]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <div className="mx-auto min-h-dvh max-w-lg px-4 pb-32 pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="relative mb-4 flex justify-center">
        <button
          type="button"
          onClick={() => (route === '/' ? hopMascot() : navigate('/'))}
          className="glass puffy flex flex-col items-center rounded-full px-7 py-2 text-center transition active:scale-[0.97]"
          data-testid="title-pill"
          data-tour="title-pill"
        >
          <span className="text-xl font-extrabold leading-tight">{t('app.name')}</span>
          <span className="text-xs font-semibold text-ink-soft">{t('app.tagline')}</span>
          <span className="sr-only">{t('app.pillHint')}</span>
        </button>
        {route === '/settings' && <TourHelpButton />}
      </header>
      <main ref={mainRef}>
        <h1 className="sr-only">{t(route === '/' ? 'nav.today' : (`nav.${route.slice(1)}` as 'nav.today'))}</h1>
        <div key={route} className={slideClass} data-testid="screen">
          {route === '/' && data && <TodayScreen data={data} prefs={prefs} today={today} />}
          {route === '/calendar' && data && <CalendarScreen data={data} prefs={prefs} today={today} />}
          {route === '/insights' && data && <InsightsScreen data={data} />}
          {route === '/wellness' && data && <WellnessScreen prefs={prefs} data={data} today={today} />}
          {route === '/settings' && <SettingsScreen prefs={prefs} />}
        </div>
      </main>
      <BottomNav route={route} navigate={navigate} />
      {tour.running && tour.step && (
        <Tour
          step={tour.step}
          index={tour.index}
          total={tour.total}
          name={mascotName(prefs.mascot, t)}
          look={prefs.mascot}
          reduceMotion={prefersReducedMotion(prefs.reducedMotion)}
          onBack={tour.back}
          onNext={tour.next}
          onSkip={tour.skip}
        />
      )}
    </div>
  );
}
