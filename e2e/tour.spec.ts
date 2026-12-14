import { expect, test, type Page } from '@playwright/test';
import { finishOnboarding } from './helpers';

const iso = (daysAgo: number) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

async function seed(page: Page, o: { full: boolean; locale?: 'en' | 'es'; theme?: 'dark'; motion?: 'on' | 'off' }) {
  await page.goto('/');
  await page.evaluate(
    async ({ full, days, locale, theme, motion }) => {
      const db = await new Promise<IDBDatabase>((res) => {
        const r = indexedDB.open('floue');
        r.onsuccess = () => res(r.result);
      });
      const tx = db.transaction(['prefs', 'dailyLogs'], 'readwrite');
      tx.objectStore('prefs').put({
        id: 'prefs',
        onboarded: true,
        locale,
        weekStart: 'locale',
        palette: 'floue',
        reducedMotion: motion,
        updatedAt: 0,
        theme,
        tourSeen: 1,
        mascot: { kind: 'cat', name: 'Miso', headwear: 'beanie' },
        phaseColors: { menstruation: '#f792b8', follicular: '#9fdcae', ovulation: '#fcc08f', luteal: '#b4b6f5', late: '#dfe3ea' },
      });
      if (full) for (const d of days) tx.objectStore('dailyLogs').put({ date: d, updatedAt: 0, rev: 1, flow: 'medium' });
      await new Promise((r) => (tx.oncomplete = r));
      db.close();
    },
    {
      full: o.full,
      locale: o.locale ?? 'en',
      theme: o.theme,
      motion: o.motion ?? 'on',
      days: [iso(60), iso(59), iso(58), iso(31), iso(30), iso(29), iso(3), iso(2), iso(1)],
    },
  );
}

/** Opens Settings and starts the tour from the "?" bubble. */
async function startFromHelp(page: Page) {
  await page.goto('/settings');
  await page.getByTestId('tour-help').click();
  const tour = page.getByTestId('tour');
  await expect(tour).toBeVisible();
  return tour;
}

type Box = { x: number; y: number; width: number; height: number };
const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

/** Walks every stop: the spotlight sits on its target, and the friend and bubble never cover it. */
async function walk(page: Page, shots?: string) {
  const tour = page.getByTestId('tour');
  const seen: string[] = [];
  for (let i = 0; i < 14; i++) {
    await expect(tour).not.toHaveAttribute('data-spot', 'pending', { timeout: 3000 });
    await page.waitForTimeout(250); // scrolling settles
    const step = (await tour.getAttribute('data-step'))!;
    const spot = (await tour.getAttribute('data-spot'))!;
    seen.push(`${step}:${spot}`);
    if (spot === 'target' || spot === 'fallback') {
      const id = (await tour.getAttribute('data-target'))!;
      const hole = (await page.getByTestId('tour-hole').boundingBox())!;
      const narrator = (await page.getByTestId('tour-narrator').boundingBox())!;
      const target = (await page.locator(`[data-tour="${id}"]`).first().boundingBox())!;
      const vp = page.viewportSize()!;
      const x = Math.max(0, target.x);
      const y = Math.max(0, target.y);
      const visible = { x, y, width: Math.min(vp.width, target.x + target.width) - x, height: Math.min(vp.height, target.y + target.height) - y };
      expect(overlap(hole, visible), `${step}: the spotlight is on its target`).toBeGreaterThan(visible.width * visible.height * 0.9);
      expect(overlap(hole, narrator), `${step}: the friend and bubble stay clear of it`).toBeLessThanOrEqual(4 * hole.width);
    }
    if (shots) await page.screenshot({ path: `${shots}-${String(i).padStart(2, '0')}-${step}.png` });
    await page.getByTestId('tour-next').click();
    if (i < 13) await expect(tour).not.toHaveAttribute('data-step', step); // the next stop has begun
  }
  await expect(tour).toHaveCount(0);
  return seen;
}

for (const size of [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`full tour at ${size.width}×${size.height}, with data`, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile-chromium', 'sizes are set per test');
    test.setTimeout(120_000);
    await page.setViewportSize(size);
    await seed(page, { full: true });
    await startFromHelp(page);
    const seen = await walk(page, info.outputPath(`tour-${size.width}`));
    // With data, every stop that has a target finds the real one.
    for (const id of ['title', 'flower', 'greeting', 'quick-log', 'log-today', 'next-period', 'bottom-nav', 'calendar', 'garden', 'insights', 'wellness', 'settings'])
      expect(seen).toContain(`${id}:target`);
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByTestId('tour-help')).toBeFocused();
  });
}

test('seed state: fallbacks or no spotlight, never empty space', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile-chromium', 'one run is enough');
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 360, height: 640 });
  await seed(page, { full: false });
  await startFromHelp(page);
  const seen = await walk(page);
  for (const s of ['flower:fallback', 'greeting:none', 'quick-log:none', 'log-today:fallback', 'next-period:none', 'garden:fallback', 'insights:fallback'])
    expect(seen).toContain(s);
});

test('dark theme, Spanish, reduced motion: nothing moves', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile-chromium', 'one run is enough');
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, { full: true, locale: 'es', theme: 'dark', motion: 'on' });
  await page.goto('/settings');
  await page.getByTestId('tour-help').click();
  const tour = page.getByRole('dialog', { name: 'Visita guiada de Petalli' });
  await expect(tour).toContainText('¡Hola, soy Miso!');
  await tour.getByRole('button', { name: 'Siguiente' }).click();
  await expect(tour).toHaveAttribute('data-spot', 'target');
  expect(await page.getByTestId('tour-hint').evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  expect(await page.getByTestId('tour-hole').evaluate((el) => getComputedStyle(el).transitionDuration)).toMatch(/^0s/);
  await page.screenshot({ path: info.outputPath('tour-dark-es.png') });
  await page.keyboard.press('Escape');
  await expect(tour).toHaveCount(0);
});

test('with motion on, the gesture hint moves', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile-chromium', 'one run is enough');
  await seed(page, { full: true, motion: 'off' });
  const tour = await startFromHelp(page);
  await page.getByTestId('tour-next').click();
  await expect(tour).toHaveAttribute('data-spot', 'target');
  expect(await page.getByTestId('tour-hint').evaluate((el) => getComputedStyle(el).animationName)).toBe('tour-tap');
});

for (const locale of ['en', 'es'] as const)
  test(`the "?" bubble sits beside the title pill without touching it (${locale}, 360 px)`, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile-chromium', 'one run is enough');
    await page.setViewportSize({ width: 360, height: 640 });
    await seed(page, { full: false, locale });
    await page.goto('/settings');
    const pill = (await page.getByTestId('title-pill').boundingBox())!;
    const help = (await page.getByTestId('tour-help').boundingBox())!;
    expect(help.x).toBeGreaterThanOrEqual(pill.x + pill.width + 2);
    expect(help.x + help.width).toBeLessThanOrEqual(360);
    expect(help.width).toBeGreaterThanOrEqual(44);
    expect(help.height).toBeGreaterThanOrEqual(44);
    expect(Math.abs(help.y + help.height / 2 - (pill.y + pill.height / 2))).toBeLessThanOrEqual(2);
    await page.goto('/');
    await expect(page.getByTestId('tour-help')).toHaveCount(0);
  });

test('a new user gets the tour once, right after onboarding', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile-chromium', 'one run is enough');
  await page.goto('/');
  await page.getByRole('button', { name: 'English' }).click();
  await page.getByRole('button', { name: "Let's begin" }).click();
  await page.getByRole('button', { name: "I'm not sure" }).click();
  await page.getByRole('button', { name: 'No idea' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await finishOnboarding(page); // expects the tour, then skips it
  await page.reload();
  await expect(page.getByTestId('screen')).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.getByTestId('tour')).toHaveCount(0);
});

