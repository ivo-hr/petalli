import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../app/App';
import { repo } from '../../db/repositories';
import { addDays, todayIso } from '../../domain/dates';
import { MASCOT_KINDS } from '../../domain/types';
import { BUST_ASPECT, bustBox } from '../mascot/Mascot';
import { ANCHORS } from '../mascot/accessories';
import { askForTip, resetThread, THREAD_CAP, useThread } from './session';

beforeEach(async () => {
  await repo.deleteEverything();
  resetThread();
  window.history.replaceState(null, '', '/wellness');
  // Reduced motion: no typing delay, no type-out (the app applies this setting).
  await repo.savePrefs({ onboarded: true, locale: 'en', reducedMotion: 'on', mascot: { kind: 'koala', headwear: 'beanie', name: 'Mochi' } });
  await repo.addPeriodStart(addDays(todayIso(), -4), 'user');
});
afterEach(() => {
  delete document.documentElement.dataset.motion;
});


const openWellness = async () => {
  render(<App />);
  return screen.findByTestId('wellness');
};

describe('Wellness screen', () => {
  it('deep links to /wellness, with the nav item current', async () => {
    await openWellness();
    expect(screen.getByRole('link', { current: 'page' })).toHaveAccessibleName('Wellness');
    expect(screen.getByRole('heading', { name: 'Wellness', level: 2 })).toBeInTheDocument();
  });

  it('has exactly four tip buttons and nothing to type', async () => {
    const root = await openWellness();
    const group = within(root).getByRole('group', { name: 'What kind of tip?' });
    expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual(['Food', 'Move', 'Comfort', 'Calm']);
    expect(root.querySelectorAll('input, textarea, select, [contenteditable]')).toHaveLength(0);
  });

  it('opens with the friend asking, and no tip yet', async () => {
    await openWellness();
    const thread = screen.getByRole('log', { name: 'Chat with Mochi' });
    expect(thread).toHaveTextContent('What would help today?');
    // The note: suggestions, reviewed and sourced, nothing leaves the device to choose them.
    const note = within(thread).getByTestId('wellness-disclaimer');
    expect(note).toHaveTextContent('Tips are only suggestions, not medical advice.');
    expect(note).toHaveTextContent('No data leaves the device to choose them');
    expect(note.compareDocumentPosition(within(thread).getByText('What would help today?', { selector: '.sr-only' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(thread).queryAllByTestId('tip')).toHaveLength(0);
  });

  it('adds a new bubble under the last one on every tap; earlier ones stay', async () => {
    const user = userEvent.setup();
    await openWellness();
    await user.click(screen.getByRole('button', { name: 'Food' }));
    await waitFor(() => expect(screen.getAllByTestId('tip')).toHaveLength(1));
    await user.click(screen.getByRole('button', { name: 'Calm' }));
    await waitFor(() => expect(screen.getAllByTestId('tip')).toHaveLength(2));
    const [first, second] = screen.getAllByTestId('tip');
    expect(first!.dataset.tipId).toMatch(/^food-/);
    expect(second!.dataset.tipId).toMatch(/^calm-/);
    expect(first!.compareDocumentPosition(second!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Only the newest bubble has a tail.
    expect(first!.querySelector('.bubble-tail')).toBeNull();
    expect(second!.querySelector('.bubble-tail')).not.toBeNull();
  });

  it('keeps the chat when switching tabs and coming back', async () => {
    const user = userEvent.setup();
    await openWellness();
    await user.click(screen.getByRole('button', { name: 'Move' }));
    await waitFor(() => expect(screen.getAllByTestId('tip')).toHaveLength(1));
    await user.click(screen.getByRole('link', { name: 'Settings' }));
    await user.click(screen.getByRole('link', { name: 'Wellness' }));
    expect(await screen.findAllByTestId('tip')).toHaveLength(1);
  });

  it('folds steps behind More; the source label opens in a new tab', async () => {
    const user = userEvent.setup();
    await openWellness();
    await user.click(screen.getByRole('button', { name: 'Comfort' }));
    const tip = await screen.findByTestId('tip');
    const more = within(tip).getByRole('button', { name: 'More' });
    expect(more).toHaveAttribute('aria-expanded', 'false');
    expect(within(tip).queryByRole('list')).toBeNull();
    await user.click(more);
    expect(within(tip).getByRole('list')).toBeVisible();
    expect(within(tip).getByRole('button', { name: 'Less' })).toHaveAttribute('aria-expanded', 'true');

    const source = within(tip).getByTestId('tip-source');
    expect(source).toHaveAttribute('target', '_blank');
    expect(source).toHaveAttribute('rel', 'noopener noreferrer');
    // Bottom-left: the label comes before the other footer controls.
    expect(source.compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('reacts to what was logged today: the tip, the why line and the care note behind More › Safety', async () => {
    await repo.upsertLog(todayIso(), { physical: ['cramps'] });
    const user = userEvent.setup();
    await openWellness();
    await user.click(screen.getByRole('button', { name: 'Comfort' }));
    const tip = await screen.findByTestId('tip');
    expect(['comfort-heat', 'comfort-warm-bath', 'comfort-rest-position']).toContain(tip.dataset.tipId);
    expect(tip).toHaveTextContent('Because you logged cramps today');
    const care = within(tip).getByTestId('care-note');
    expect(care).toHaveAttribute('data-care', 'periodPain');
    expect(care).not.toBeVisible(); // folded inside More, then again behind Safety
    await user.click(within(tip).getByRole('button', { name: 'More' }));
    expect(care).not.toBeVisible();
    await user.click(within(tip).getByRole('button', { name: 'Safety and when to get help' }));
    expect(care).toBeVisible();
    expect(care).toHaveTextContent('When to get period pain checked');
    expect(within(tip).getByTestId('tip-precautions')).toBeVisible(); // with the precautions
  });

  it('keeps the symptom care note away when that symptom was not logged', async () => {
    const user = userEvent.setup();
    await openWellness();
    await user.click(screen.getByRole('button', { name: 'Comfort' }));
    await screen.findByTestId('tip');
    expect(screen.queryByTestId('care-note')).toBeNull();
  });

  it('low energy: a gentle movement tip, which still says when to stop', async () => {
    await repo.upsertLog(todayIso(), { energy: 'low' });
    const user = userEvent.setup();
    await openWellness();
    await user.click(screen.getByRole('button', { name: 'Move' }));
    const tip = await screen.findByTestId('tip');
    expect(tip).toHaveTextContent('Because you logged low energy today');
    await user.click(within(tip).getByRole('button', { name: 'More' }));
    const care = within(tip).getByRole('button', { name: 'Safety and when to get help' });
    expect(care).toHaveAttribute('aria-expanded', 'false');
    expect(within(tip).getByTestId('tip-precautions')).not.toBeVisible();
    await user.click(care);
    expect(care).toHaveAttribute('aria-expanded', 'true');
    expect(within(tip).getByTestId('tip-precautions')).toBeVisible();
    expect(within(tip).getByTestId('tip-precautions')).toHaveTextContent(/Stop if/);
  });

  it('the low-mood note (024, 112) sits behind More › Safety too, even on a tip without precautions', async () => {
    await repo.upsertLog(todayIso(), { mood: ['sad'] });
    const user = userEvent.setup();
    await openWellness();
    // Tap Calm until a tip carrying the low-mood note comes up.
    let withNote: HTMLElement | undefined;
    for (let i = 0; i < 12 && !withNote; i++) {
      await user.click(screen.getByRole('button', { name: 'Calm' }));
      await waitFor(() => expect(screen.getAllByTestId('tip')).toHaveLength(i + 1));
      withNote = screen.getAllByTestId('tip').find((el) => el.querySelector('[data-care="lowMood"]'));
    }
    expect(withNote).toBeDefined();
    await user.click(within(withNote!).getByRole('button', { name: 'More' }));
    await user.click(within(withNote!).getByRole('button', { name: 'Safety and when to get help' }));
    expect(within(withNote!).getByTestId('care-note')).toHaveTextContent(/024.*112/);
  });

  it('falls back to the last two days, and says so', async () => {
    await repo.upsertLog(addDays(todayIso(), -1), { physical: ['bloating'] });
    const user = userEvent.setup();
    await openWellness();
    await user.click(screen.getByRole('button', { name: 'Food' }));
    const tip = await screen.findByTestId('tip');
    expect(tip.dataset.tipId).toBe('food-bloating-gentle');
    expect(tip).toHaveTextContent('Because you logged bloating in the last couple of days');
  });

  it('food tips list the allergens and the vegan/vegetarian options', async () => {
    const user = userEvent.setup();
    await openWellness();
    // Tap until a tip with an allergen comes up (each tap brings a new one).
    let withAllergens: HTMLElement | undefined;
    for (let i = 0; i < 12 && !withAllergens; i++) {
      await user.click(screen.getByRole('button', { name: 'Food' }));
      await waitFor(() => expect(screen.getAllByTestId('tip')).toHaveLength(i + 1));
      withAllergens = screen.getAllByTestId('tip').find((el) => el.querySelector('[data-testid="tip-allergens"]'));
    }
    expect(withAllergens).toBeDefined();
    expect(within(withAllergens!).getByTestId('tip-allergens')).toHaveTextContent(/^Contains: /);
    expect(withAllergens).toHaveTextContent(/Vegan options: /);
  });

  it('speaks Spanish: why line and the Spanish source page', async () => {
    await repo.savePrefs({ locale: 'es' });
    await repo.upsertLog(todayIso(), { physical: ['cramps'] });
    const user = userEvent.setup();
    await openWellness();
    await user.click(screen.getByRole('button', { name: 'Alivio' }));
    const tip = await screen.findByTestId('tip');
    expect(tip).toHaveTextContent('Porque hoy has anotado calambres');
    const source = within(tip).getByTestId('tip-source');
    expect(source).toHaveTextContent('MedlinePlus');
    expect(source).toHaveAttribute('href', 'https://medlineplus.gov/spanish/periodpain.html');
  });

  it('shows the friend big and decorative, as the chosen species', async () => {
    await openWellness();
    const bust = screen.getByTestId('mascot-bust');
    expect(bust).toHaveAttribute('data-kind', 'koala');
    expect(bust.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('the saved-tips bubble shows the heart only, and opens an empty sheet', async () => {
    const user = userEvent.setup();
    await openWellness();
    await user.click(screen.getByRole('button', { name: 'Saved tips' }));
    const dialog = screen.getByRole('dialog', { name: 'Saved tips' });
    expect(dialog).toHaveTextContent('Hold a tip to keep it here.');
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('speaks Spanish', async () => {
    await repo.savePrefs({ locale: 'es' });
    await openWellness();
    await act(async () => {});
    expect(screen.getByRole('link', { current: 'page' })).toHaveAccessibleName('Bienestar');
    expect(screen.getByTestId('thread')).toHaveTextContent('¿En qué te echo una mano hoy?');
    const group = screen.getByRole('group', { name: '¿Qué tipo de consejo?' });
    expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual(['Comida', 'Movimiento', 'Alivio', 'Calma']);
  });
});

describe('saving tips', () => {
  const hold = async (el: Element, move = 0) => {
    fireEvent.pointerDown(el, { pointerType: 'touch', clientX: 50, clientY: 50 });
    if (move) fireEvent.pointerMove(el, { pointerType: 'touch', clientX: 50, clientY: 50 + move });
    await act(() => new Promise((r) => setTimeout(r, 560)));
    fireEvent.pointerUp(el, { pointerType: 'touch' });
    fireEvent.click(el);
  };
  const firstTip = async (button = 'Calm') => {
    const user = userEvent.setup();
    await openWellness();
    await user.click(screen.getByRole('button', { name: button }));
    return screen.findByTestId('tip');
  };

  it('press and hold saves: heart, pink outline, toast, count; hold again unsaves with undo', async () => {
    const tip = await firstTip();
    const id = tip.dataset.tipId!;
    expect(screen.queryByTestId('saved-count')).toBeNull();
    await hold(tip);
    await waitFor(() => expect(tip).toHaveAttribute('data-saved', 'true'));
    expect(within(tip).getByTestId('tip-heart')).toBeInTheDocument();
    expect(tip).toHaveClass('ring-2');
    expect(await screen.findByText('Tip saved')).toBeInTheDocument();
    expect(screen.getByTestId('saved-count')).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: 'Saved tips: 1' })).toBeInTheDocument();
    expect((await repo.listSavedTips()).map((t) => t.tipId)).toEqual([id]);

    await hold(tip);
    await waitFor(() => expect(tip).not.toHaveAttribute('data-saved'));
    expect(await screen.findByText('Tip removed from saved')).toBeInTheDocument();
    expect(await repo.listSavedTips()).toEqual([]);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(tip).toHaveAttribute('data-saved', 'true'));
  });

  it('a scroll is not a hold, and holding the source label does not save', async () => {
    const tip = await firstTip();
    await hold(tip, 30);
    expect(tip).not.toHaveAttribute('data-saved');
    await hold(within(tip).getByTestId('tip-source'));
    expect(tip).not.toHaveAttribute('data-saved');
    expect(await repo.listSavedTips()).toEqual([]);
  });

  it('Enter or Space on a focused tip saves and unsaves; screen readers hear how and the state', async () => {
    const tip = await firstTip();
    expect(tip).toHaveAttribute('tabindex', '0');
    expect(tip).toHaveAccessibleDescription('Press and hold, or press Enter, to save this tip.');
    tip.focus();
    fireEvent.keyDown(tip, { key: 'Enter' });
    await waitFor(() => expect(tip).toHaveAttribute('data-saved', 'true'));
    expect(tip).toHaveAccessibleDescription('Saved tip. Press and hold, or press Enter, to remove it from saved.');
    fireEvent.keyDown(tip, { key: ' ' });
    await waitFor(() => expect(tip).not.toHaveAttribute('data-saved'));
  });

  it('the saved sheet groups by category in button order, newest first, and hides withdrawn tips with a note', async () => {
    await repo.saveTip('calm-box-breathing', 1000);
    await repo.saveTip('food-hydration', 2000);
    await repo.saveTip('calm-slow-breathing', 3000);
    await repo.saveTip('a-tip-from-an-older-release', 4000);
    const user = userEvent.setup();
    await openWellness();
    await waitFor(() => expect(screen.getByTestId('saved-count')).toHaveTextContent('3'));
    await user.click(screen.getByRole('button', { name: 'Saved tips: 3' }));
    const dialog = await screen.findByRole('dialog', { name: 'Saved tips' });
    await within(dialog).findByTestId('saved-group-food');
    const groups = within(dialog).getAllByRole('region').map((g) => g.getAttribute('data-testid'));
    expect(groups).toEqual(['saved-group-food', 'saved-group-calm']); // empty groups hidden
    expect(within(dialog).getByTestId('saved-group-calm')).toHaveTextContent('Calm· 2');
    const calm = within(within(dialog).getByTestId('saved-group-calm')).getAllByTestId('tip');
    expect(calm.map((t) => t.dataset.tipId)).toEqual(['calm-slow-breathing', 'calm-box-breathing']);
    expect(calm[0]).not.toHaveTextContent('A general tip'); // no "why today" in the saved list
    expect(within(dialog).getByTestId('saved-retired')).toHaveTextContent("One saved tip was withdrawn in an update, so it's hidden.");

    // Hold to unsave, from the sheet.
    await hold(calm[1]!);
    await waitFor(() => expect(within(within(dialog).getByTestId('saved-group-calm')).getAllByTestId('tip')).toHaveLength(1));
    expect(await screen.findByText('Tip removed from saved')).toBeInTheDocument();
  });
});

describe('talking and typing out (motion on)', () => {
  beforeEach(async () => {
    await repo.savePrefs({ reducedMotion: 'off' });
  });
  /** The opening line types out first; taps wait until the friend has finished. */
  const openedAndSaid = async () => {
    await openWellness();
    await waitFor(() => expect(screen.queryByTestId('talking-mouth')).toBeNull(), { timeout: 3000 });
  };

  it('types the tip out while the friend talks, then shows the footer; a tap finishes it', async () => {
    const user = userEvent.setup();
    await openedAndSaid();

    await user.click(screen.getByRole('button', { name: 'Food' }));
    expect(screen.getByTestId('talking-mouth')).toBeInTheDocument(); // talking over the typing dots
    const tip = await screen.findByTestId('tip', {}, { timeout: 2000 });
    expect(tip).toHaveAttribute('data-typing', 'true');
    expect(within(tip).getByTestId('tip-footer')).toHaveClass('invisible');
    // Screen readers get the whole text at once.
    expect(within(tip).getByText(/Lentils, white beans and peas/, { selector: '.sr-only' })).toBeInTheDocument();
    await user.click(tip); // tap to skip ahead
    expect(tip).not.toHaveAttribute('data-typing');
    expect(within(tip).getByTestId('tip-footer')).not.toHaveClass('invisible');
    await waitFor(() => expect(screen.queryByTestId('talking-mouth')).toBeNull());
  });

  it('a new tap mid-sentence finishes the current bubble, then brings the next tip', async () => {
    const user = userEvent.setup();
    await openWellness(); // tap straight away, while the opening line is still typing
    await user.click(screen.getByRole('button', { name: 'Calm' }));
    const first = await screen.findByTestId('tip', {}, { timeout: 2000 });
    expect(first).toHaveAttribute('data-typing', 'true');
    await user.click(screen.getByRole('button', { name: 'Food' }));
    expect(first).not.toHaveAttribute('data-typing');
    await waitFor(() => expect(screen.getAllByTestId('tip')).toHaveLength(2), { timeout: 2000 });
  });

  it("doesn't type a bubble out again after switching tabs", async () => {
    const user = userEvent.setup();
    await openedAndSaid();
    await user.click(screen.getByRole('button', { name: 'Move' }));
    const tip = await screen.findByTestId('tip', {}, { timeout: 2000 });
    await user.click(tip);
    await user.click(screen.getByRole('link', { name: 'Settings' }));
    await user.click(screen.getByRole('link', { name: 'Wellness' }));
    const again = await screen.findByTestId('tip');
    expect(again).not.toHaveAttribute('data-typing');
    expect(screen.queryByTestId('talking-mouth')).toBeNull();
  });
});

describe('chat session', () => {
  it('caps the chat, dropping the oldest bubbles', async () => {
    const { result } = renderHook(() => useThread());
    await act(async () => {
      for (let i = 0; i < THREAD_CAP + 3; i++) await askForTip('food', async () => ({ tipId: `t${i}` }), true);
    });
    expect(result.current).toHaveLength(THREAD_CAP);
    expect(result.current[0]).toMatchObject({ kind: 'tip', tipId: 't3' });
  });

  it('turns a failed pick into an error bubble, and ignores taps while typing', async () => {
    const { result } = renderHook(() => useThread());
    let fail!: (e: Error) => void;
    let first!: Promise<void>;
    act(() => {
      first = askForTip('calm', () => new Promise((_, rej) => (fail = rej)), true);
    });
    await act(() => askForTip('food', async () => ({ tipId: 'ignored' }), true));
    expect(result.current).toEqual([{ id: 1, kind: 'typing', category: 'calm' }]);
    await act(async () => {
      fail(new Error('chunk failed'));
      await first;
    });
    expect(result.current).toEqual([{ id: 1, kind: 'error', category: 'calm' }]);
  });
});

describe('bust framing', () => {
  it('frames every species from above the head to below the neck, at one aspect', () => {
    for (const kind of MASCOT_KINDS) {
      const a = ANCHORS[kind];
      const b = bustBox(kind);
      expect(b.h / b.w, kind).toBeCloseTo(BUST_ASPECT);
      expect(b.y, kind).toBeLessThan(a.headY - a.headR); // room for hats and ears
      expect(b.y + b.h, kind).toBeGreaterThan(a.neckY); // neckwear shows
      expect(b.x, kind).toBeLessThan(-a.headR); // the whole head fits sideways
      expect(b.x + b.w, kind).toBeGreaterThan(a.headR);
    }
  });
});
