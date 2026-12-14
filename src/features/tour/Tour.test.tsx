import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../app/App';
import { repo } from '../../db/repositories';
import { addDays, todayIso } from '../../domain/dates';
import { holeFor, placeNarrator } from './spotlight';
import { activeSteps, TOUR_STEPS, TOUR_VERSION } from './steps';
import { startTour } from './useTour';
import { showToast } from '../../components/Toast';

beforeEach(async () => {
  await repo.deleteEverything();
  window.history.replaceState(null, '', '/');
  await repo.savePrefs({ onboarded: true, locale: 'en', reducedMotion: 'on', tourSeen: TOUR_VERSION, mascot: { kind: 'frog', name: 'Pip' } });
});

const withPeriod = () => repo.addPeriodStart(addDays(todayIso(), -4), 'user');
const open = async (path = '/', name = 'Petalli guided tour') => {
  window.history.replaceState(null, '', path);
  render(<App />);
  await screen.findByTestId('screen');
  await act(async () => startTour());
  return screen.findByRole('dialog', { name });
};
const stepId = () => screen.getByTestId('tour').getAttribute('data-step');

describe('guided tour', () => {
  it('opens as a labelled modal dialog with the friend introducing itself, focus on Next', async () => {
    const dialog = await open();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByTestId('tour-text')).toHaveTextContent("Hi, I'm Pip!");
    expect(within(dialog).getByTestId('tour-text')).toHaveAttribute('aria-live', 'polite');
    expect(within(dialog).getByRole('button', { name: 'Next' })).toHaveFocus();
    expect(within(dialog).getByRole('button', { name: 'Back' })).toBeDisabled();
    expect(within(dialog).getByTestId('tour-progress')).toHaveTextContent(`Step 1 of ${TOUR_STEPS.length}`);
    expect(within(dialog).queryByRole('list')).toBeNull();
  });

  it('walks every stop across the screens, then returns to where it started and marks it seen', async () => {
    await withPeriod();
    await repo.savePrefs({ tourSeen: undefined });
    const user = userEvent.setup();
    await open('/settings');
    const visited: string[] = [];
    const paths: string[] = [];
    for (let i = 0; i < TOUR_STEPS.length; i++) {
      visited.push(stepId()!);
      paths.push(window.location.pathname);
      await user.click(screen.getByTestId('tour-next'));
    }
    expect(visited).toEqual(TOUR_STEPS.map((s) => s.id));
    expect(paths).toContain('/calendar');
    expect(paths).toContain('/insights');
    expect(paths).toContain('/wellness');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(window.location.pathname).toBe('/settings'));
    expect(screen.getByRole('link', { current: 'page' })).toHaveAccessibleName('Settings');
    await waitFor(async () => expect((await repo.getPrefs())?.tourSeen).toBe(TOUR_VERSION));
  }, 15_000);

  it('the last button says Done', async () => {
    const user = userEvent.setup();
    await open();
    for (let i = 0; i < TOUR_STEPS.length - 1; i++) await user.click(screen.getByTestId('tour-next'));
    expect(screen.getByTestId('tour-next')).toHaveTextContent('Done');
  }, 15_000);

  it('Back goes back; arrow keys move; Esc skips and counts as seen', async () => {
    await repo.savePrefs({ tourSeen: 0 });
    const dialog = await open();
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(stepId()).toBe('flower');
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
    expect(stepId()).toBe('title');
    await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Back' }));
    expect(stepId()).toBe('hello');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(async () => expect((await repo.getPrefs())?.tourSeen).toBe(TOUR_VERSION));
  });

  it('Skip tour ends it on the screen it started from', async () => {
    const user = userEvent.setup();
    await open('/insights');
    for (let i = 0; i < 9; i++) await user.click(screen.getByTestId('tour-next')); // now on Calendar
    expect(window.location.pathname).toBe('/calendar');
    await user.click(screen.getByRole('button', { name: 'Skip tour' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(window.location.pathname).toBe('/insights'));
  });

  it("the phone's back button closes it, without leaving extra history behind", async () => {
    const user = userEvent.setup();
    await open('/calendar');
    for (let i = 0; i < 3; i++) await user.click(screen.getByTestId('tour-next'));
    await act(async () => {
      window.history.back();
      await new Promise((r) => setTimeout(r, 50));
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(window.location.pathname).toBe('/calendar'));
  });

  it('keeps focus inside the bubble and gives it back afterwards', async () => {
    window.history.replaceState(null, '', '/settings');
    render(<App />);
    await screen.findByTestId('screen');
    const before = screen.getByRole('link', { name: 'Calendar' });
    before.focus();
    await act(async () => startTour());
    const dialog = await screen.findByRole('dialog');
    const next = within(dialog).getByTestId('tour-next');
    expect(next).toHaveFocus();
    fireEvent.keyDown(dialog, { key: 'Tab' });
    expect(dialog.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
    expect(dialog.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(before).toHaveFocus());
  });

  it('taps on the dim area do nothing, and the tour changes no data', async () => {
    await withPeriod();
    await repo.upsertLog(todayIso(), { physical: ['cramps'] });
    await repo.saveTip('calm-box-breathing', 1);
    const snapshot = async () => {
      const [logs, events, customs, saved, prefs] = await Promise.all([
        repo.db.dailyLogs.toArray(),
        repo.db.cycleEvents.toArray(),
        repo.db.customSymptoms.toArray(),
        repo.db.savedTips.toArray(),
        repo.getPrefs(),
      ]);
      const { tourSeen: _seen, updatedAt: _at, ...rest } = prefs!;
      return { logs, events, customs, saved, prefs: rest };
    };
    const before = await snapshot();
    const user = userEvent.setup();
    await open();
    await user.click(screen.getByTestId('tour-blocker'));
    expect(stepId()).toBe('hello');
    for (let i = 0; i < TOUR_STEPS.length; i++) {
      await user.click(screen.getByTestId('tour-blocker'));
      await user.click(screen.getByTestId('tour-next'));
    }
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await snapshot()).toEqual(before);
  }, 15_000);

  it('sideways swipes do nothing while it is open', async () => {
    await open();
    const main = screen.getByTestId('screen').parentElement!;
    const at = (x: number, y: number) => [{ clientX: x, clientY: y }];
    fireEvent.touchStart(main, { touches: at(600, 300) });
    for (const x of [500, 450, 400]) fireEvent.touchMove(main, { touches: at(x, 305) });
    fireEvent.touchEnd(main, { changedTouches: at(400, 305) });
    expect(window.location.pathname).toBe('/');
    expect(stepId()).toBe('hello');
  });

  it('uses the fallback wording when a target is not on screen (the seed state)', async () => {
    // No period logged: no flower, no greeting, no quick log.
    const user = userEvent.setup();
    await open();
    await user.click(screen.getByTestId('tour-next'));
    await user.click(screen.getByTestId('tour-next'));
    expect(stepId()).toBe('flower');
    await waitFor(() => expect(screen.getByTestId('tour-text')).toHaveTextContent('Your flower starts as a seed'), { timeout: 2500 });
    await user.click(screen.getByTestId('tour-next'));
    await waitFor(() => expect(screen.getByTestId('tour-text')).toHaveTextContent("Once your flower blooms, I'll say hello"), { timeout: 2500 });
    expect(screen.getByTestId('tour')).toHaveAttribute('data-spot', 'none');
    expect(screen.queryByTestId('tour-hole')).toBeNull();
    expect(screen.queryByTestId('tour-hint')).toBeNull();
  });

  it('speaks Spanish', async () => {
    await repo.savePrefs({ locale: 'es' });
    const dialog = await open('/', 'Visita guiada de Petalli');
    expect(within(dialog).getByTestId('tour-text')).toHaveTextContent('¡Hola, soy Pip!');
    expect(within(dialog).getByRole('button', { name: 'Siguiente' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Saltar la visita' })).toBeInTheDocument();
  });
});

describe('when the tour appears', () => {
  it('a new user (tourSeen 0) gets it once, on Today, by itself; never again after skipping', async () => {
    await withPeriod();
    await repo.savePrefs({ tourSeen: 0 });
    window.history.replaceState(null, '', '/settings');
    const { unmount } = render(<App />);
    const dialog = await screen.findByRole('dialog', { name: 'Petalli guided tour' }, { timeout: 6000 });
    expect(window.location.pathname).toBe('/');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(async () => expect((await repo.getPrefs())?.tourSeen).toBe(TOUR_VERSION));
    unmount();
    render(<App />);
    await screen.findByTestId('screen');
    await act(() => new Promise((r) => setTimeout(r, 1200)));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('New: a guided tour of Petalli')).toBeNull();
  }, 15_000);

  it('someone who had Petalli before gets a one-time toast instead, and Show me starts it', async () => {
    await repo.savePrefs({ tourSeen: undefined });
    const user = userEvent.setup();
    render(<App />);
    await screen.findByTestId('screen');
    const toast = await screen.findByText('New: a guided tour of Petalli', {}, { timeout: 3000 });
    expect(screen.queryByRole('dialog')).toBeNull(); // never auto-started
    await waitFor(async () => expect((await repo.getPrefs())?.tourSeen).toBe(TOUR_VERSION)); // offered once
    await user.click(within(toast.closest('[data-testid="toast"]') as HTMLElement).getByRole('button', { name: 'Show me' }));
    expect(await screen.findByRole('dialog', { name: 'Petalli guided tour' })).toBeInTheDocument();
  }, 15_000);

  it('the offer never pushes away another toast (an Undo): it waits its turn', async () => {
    await repo.savePrefs({ tourSeen: undefined });
    render(<App />);
    await screen.findByTestId('screen');
    act(() => showToast('Day cleared', { duration: 2500 }));
    await act(() => new Promise((r) => setTimeout(r, 2000)));
    expect(screen.getByTestId('toast')).toHaveTextContent('Day cleared');
    expect(await screen.findByText('New: a guided tour of Petalli', {}, { timeout: 5000 })).toBeInTheDocument();
  }, 15_000);

  it('the "?" bubble sits in the header on Settings only, starts from step 1, and comes back to it', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByTestId('screen');
    expect(screen.queryByTestId('tour-help')).toBeNull();
    await user.click(screen.getByRole('link', { name: 'Settings' }));
    const help = await screen.findByRole('button', { name: 'Show the guided tour' });
    expect(help.closest('header')).not.toBeNull();
    expect(help).toHaveAttribute('data-tour', 'tour-help');
    await user.click(screen.getByTestId('tour-help'));
    await screen.findByRole('dialog', { name: 'Petalli guided tour' });
    expect(stepId()).toBe('hello');
    await waitFor(() => expect(window.location.pathname).toBe('/'));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(window.location.pathname).toBe('/settings'));
    await waitFor(() => expect(screen.getByTestId('tour-help')).toHaveFocus());
  }, 15_000);

  it('Settings › About has a row that starts it too', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/settings');
    render(<App />);
    await user.click(await screen.findByRole('button', { name: /^About/ }));
    await user.click(screen.getByTestId('about-tour'));
    expect(await screen.findByRole('dialog', { name: 'Petalli guided tour' })).toBeInTheDocument();
  });
});

describe('tour helpers', () => {
  it('steps whose `when` is false are skipped', () => {
    expect(activeSteps().map((s) => s.id)).toEqual(TOUR_STEPS.map((s) => s.id));
    const all = TOUR_STEPS.length;
    const withOff = [...TOUR_STEPS, { id: 'x', titleKey: 'tour.done.title', bodyKey: 'tour.done.body', when: () => false } as const];
    expect(withOff.filter((s) => !('when' in s) || !s.when || s.when({})).length).toBe(all);
  });

  it('pads the spotlight and keeps it on screen', () => {
    expect(holeFor({ top: 100, left: 50, width: 200, height: 40 }, 400, 800)).toEqual({ top: 92, left: 42, width: 216, height: 56 });
    const edge = holeFor({ top: -20, left: -5, width: 500, height: 40 }, 400, 800);
    expect(edge.left).toBe(4);
    expect(edge.top).toBe(4);
    expect(edge.left + edge.width).toBe(396);
  });

  it('puts the friend where it does not cover the spotlight', () => {
    expect(placeNarrator(null, 800, 300)).toEqual({ place: 'bottom', compact: false });
    expect(placeNarrator({ top: 80, left: 0, width: 300, height: 60 }, 800, 300)).toEqual({ place: 'bottom', compact: false });
    expect(placeNarrator({ top: 700, left: 0, width: 300, height: 60 }, 800, 300)).toEqual({ place: 'top', compact: false });
    // A big target in the middle of a small screen: the roomier side, compact.
    expect(placeNarrator({ top: 150, left: 0, width: 300, height: 330 }, 640, 300)).toEqual({ place: 'bottom', compact: true });
  });
});
