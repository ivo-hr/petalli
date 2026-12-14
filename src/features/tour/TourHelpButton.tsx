import { useI18n } from '../../i18n/i18n';
import { startTour } from './useTour';

/**
 * The "?" bubble beside the title pill on Settings: starts the guided tour
 * from the first stop. Absolutely placed, so the pill stays centred.
 */
export function TourHelpButton() {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={startTour}
      aria-label={t('tour.help')}
      className="glass puffy absolute right-0 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-lg font-extrabold text-ink transition active:scale-[0.95]"
      data-testid="tour-help"
      data-tour="tour-help"
    >
      <span aria-hidden="true">?</span>
    </button>
  );
}
