import { expect, test, type Page } from '@playwright/test';

const KINDS = [
  'ladybug', 'bee', 'caterpillar', 'butterfly', 'beetle', 'snail', 'frog', 'dragonfly',
  'hedgehog', 'shellduck', 'giraffe', 'elephant', 'koala', 'cat', 'dog', 'sloth',
] as const;

/** A few outfits that stress the crop: tall hats, wide face items, big neckwear. */
const OUTFITS = [
  { headwear: 'witch', face: 'heartShades', neck: 'jersey', accent: 'blaugrana' },
  { headwear: 'propeller', face: 'sleepMask', neck: 'cape' },
  {},
] as const;

async function seed(
  page: Page,
  mascot: object,
  opts: { locale?: 'en' | 'es'; theme?: 'dark'; motion?: 'on' | 'off'; today?: object } = {},
) {
  await page.goto('/');
  // First visit: onboarding. Later visits: the app. Either way the database exists.
  await expect(page.getByRole('heading', { name: /Welcome to Petalli|Today/ }).first()).toBeAttached();
  await page.evaluate(
    async ({ mascot, locale, theme, motion, today }) => {
      const db = await new Promise<IDBDatabase>((res) => {
        const r = indexedDB.open('floue');
        r.onsuccess = () => res(r.result);
      });
      const tx = db.transaction(['prefs', 'dailyLogs'], 'readwrite');
      tx.objectStore('prefs').put({
        id: 'prefs', onboarded: true, locale, weekStart: 'locale', palette: 'floue', reducedMotion: motion, updatedAt: 0, theme,
        mascot,
        phaseColors: { menstruation: '#f792b8', follicular: '#9fdcae', ovulation: '#fcc08f', luteal: '#b4b6f5', late: '#dfe3ea' },
      });
      if (today) {
        const d = new Date();
        const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        tx.objectStore('dailyLogs').put({ date, updatedAt: 0, rev: 1, ...today });
      }
      await new Promise((r) => (tx.oncomplete = r));
      db.close();
    },
    { mascot, locale: opts.locale ?? 'en', theme: opts.theme, motion: opts.motion ?? 'on', today: opts.today },
  );
}

const box = async (page: Page, sel: string) => (await page.locator(sel).last().boundingBox())!;

/** Nothing covers the buttons, the friend or the bottom bar, and the newest bubble sits above the friend. */
async function expectNoOverlap(page: Page) {
  const buttons = await box(page, '[role="group"]');
  const friend = await box(page, '.wellness-friend');
  const nav = await box(page, 'nav');
  const vp = page.viewportSize()!;
  expect(friend.y + friend.height).toBeLessThanOrEqual(nav.y + 1); // above the bar
  expect(friend.y).toBeGreaterThan(buttons.y + buttons.height); // below the buttons
  expect(nav.y + nav.height).toBeLessThanOrEqual(vp.height);
  const bubbles = page.locator('[data-testid="thread"] > div > *');
  const newest = (await bubbles.last().boundingBox())!;
  // The newest bubble ends above the friend's head (the frame's top part is hat room).
  expect(newest.y + newest.height).toBeLessThanOrEqual(friend.y + friend.height * 0.2);
  expect(newest.y).toBeGreaterThanOrEqual(buttons.y + buttons.height - 1);
  // The page itself doesn't scroll: only the chat does.
  expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(1);
}

for (const size of [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`wellness layout at ${size.width}×${size.height}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile-chromium', 'sizes are set per test');
    await page.setViewportSize(size);
    await seed(page, { kind: 'koala', headwear: 'crown', neck: 'scarf', name: 'Mochi' });
    await page.goto('/wellness');
    await expect(page.getByRole('log', { name: 'Chat with Mochi' })).toContainText('What would help today?');
    await expectNoOverlap(page);
    await page.screenshot({ path: info.outputPath(`w-${size.width}-0-open.png`) });

    await page.getByRole('button', { name: 'Food' }).click();
    await expect(page.getByTestId('tip')).toHaveCount(1);
    await expectNoOverlap(page);
    await page.screenshot({ path: info.outputPath(`w-${size.width}-1-tip.png`) });

    await page.getByTestId('tip').getByRole('button', { name: 'More' }).click();
    await page.getByRole('button', { name: 'Calm' }).click();
    await expect(page.getByTestId('tip')).toHaveCount(2);
    await expectNoOverlap(page);
    await page.screenshot({ path: info.outputPath(`w-${size.width}-2-two.png`) });

    // Five items still fit in the bottom bar, none truncated.
    for (const link of await page.locator('nav a span').all())
      expect(await link.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
}

test('wellness in Spanish and dark mode', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile-chromium', 'one run is enough');
  await page.setViewportSize({ width: 360, height: 640 });
  await seed(page, { kind: 'frog', headwear: 'sunhat' }, { locale: 'es', theme: 'dark' });
  await page.goto('/wellness');
  await expect(page.getByTestId('thread')).toContainText('¿En qué te echo una mano hoy?');
  await page.getByRole('button', { name: 'Movimiento' }).click();
  await expect(page.getByTestId('tip')).toHaveCount(1);
  await expectNoOverlap(page);
  for (const label of await page.locator('[role="group"] button span, nav a span').all())
    expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath('w-es-dark.png') });
});

test('back from wellness returns to the previous section', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile-chromium', 'one run is enough');
  await seed(page, { kind: 'bee' });
  await page.goto('/insights');
  await page.getByRole('link', { name: 'Wellness' }).click();
  await expect(page).toHaveURL(/\/wellness$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/insights$/);
});

test('every garden friend fits the bust crop', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile-chromium', 'one run is enough');
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const kind of KINDS)
    for (const [i, outfit] of OUTFITS.entries()) {
      await seed(page, { kind, ...outfit });
      await page.goto('/wellness');
      const bust = page.getByTestId('mascot-bust');
      await expect(bust).toHaveAttribute('data-kind', kind);
      await bust.screenshot({ path: info.outputPath(`bust-${kind}-${i}.png`) });
    }
});

test('every garden friend talks while a tip types out', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile-chromium', 'one run is enough');
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const kind of KINDS)
    for (const [i, outfit] of [{}, { face: 'moustache', headwear: 'beanie' }].entries()) {
      await seed(page, { kind, ...outfit }, { motion: 'off' });
      await page.goto('/wellness');
      // Freeze the mouth wide open and the body still, so the picture shows the shape.
      await page.addStyleTag({ content: '.talk-open{animation:none!important;opacity:1!important}.talk-closed{animation:none!important;opacity:0!important}.anim-squish{animation:none!important;transform:scale(1.1,0.78)!important}.anim-bob,.anim-bounce{animation:none!important}' });
      await expect(page.getByTestId('talking-mouth')).toBeVisible(); // talking through the opening line
      await page.getByTestId('mascot-bust').screenshot({ path: info.outputPath(`talk-${kind}-${i}.png`) });
      await expect(page.getByTestId('talking-mouth')).toHaveCount(0); // and stops once it's said
    }
});

test('a tip types out, and the friend talks, then stops', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile-chromium', 'one run is enough');
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, { kind: 'cat', name: 'Miso' }, { motion: 'off' });
  await page.goto('/wellness');
  await expect(page.getByTestId('talking-mouth')).toHaveCount(0);
  await page.getByRole('button', { name: 'Comfort' }).click();
  await expect(page.getByTestId('talking-mouth')).toBeVisible(); // over the typing dots and the type-out
  const tip = page.getByTestId('tip');
  await expect(tip).toBeVisible();
  await page.screenshot({ path: info.outputPath('typing-out.png') }); // usually mid-sentence
  await expect(tip).not.toHaveAttribute('data-typing');
  await expect(page.getByTestId('talking-mouth')).toHaveCount(0);
  await expect(tip.getByTestId('tip-footer')).toBeVisible();
});

test('tips work offline, from the precache, after one online visit', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'mobile-chromium', 'one run is enough');
  await seed(page, { kind: 'snail' });
  // Online once on Today: the service worker installs and precaches every built file,
  // including the tips chunk this page never asked for.
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
  });
  await context.setOffline(true);
  await page.goto('/wellness');
  await page.getByRole('button', { name: 'Food' }).click();
  await expect(page.getByTestId('tip')).toHaveAttribute('data-tip-id', /^food-/);
  await context.setOffline(false);
});

test('the Wellness screen makes no requests beyond the app itself', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile-chromium', 'one run is enough');
  await seed(page, { kind: 'bee' });
  const origin = new URL(page.url()).origin;
  const outside: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith(origin) && !r.url().startsWith('data:')) outside.push(r.url());
  });
  await page.goto('/wellness');
  for (const name of ['Food', 'Move', 'Comfort', 'Calm']) {
    await page.getByRole('button', { name }).click();
    await expect(page.getByTestId('typing')).toHaveCount(0);
  }
  await expect(page.getByTestId('tip')).toHaveCount(4);
  expect(outside).toEqual([]);
});

for (const v of [
  { name: 'light-en', locale: 'en' as const, theme: undefined, comfort: 'Comfort', more: 'More', care: 'Safety and when to get help' },
  { name: 'dark-es', locale: 'es' as const, theme: 'dark' as const, comfort: 'Alivio', more: 'Más', care: 'Seguridad y cuándo pedir ayuda' },
]) {
  test(`QA screens: care card, saved tip, saved sheet, credits (${v.name})`, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile-chromium', 'one run is enough');
    await page.setViewportSize({ width: 390, height: 844 });
    await seed(page, { kind: 'giraffe', headwear: 'sunhat', neck: 'scarf' }, { locale: v.locale, theme: v.theme, today: { physical: ['cramps'] } });
    await page.goto('/wellness');
    await page.getByRole('button', { name: v.comfort }).click();
    const tip = page.getByTestId('tip');
    await expect(tip.getByTestId('care-note')).toBeAttached();
    await tip.focus();
    await page.keyboard.press('Enter'); // save
    await expect(tip).toHaveAttribute('data-saved', 'true');
    await tip.getByRole('button', { name: v.more }).click();
    await tip.getByRole('button', { name: v.care }).click();
    await expect(tip.getByTestId('care-note')).toBeVisible();
    await page.screenshot({ path: info.outputPath(`qa-${v.name}-1-chat.png`) });
    await page.getByTestId('saved-tips-button').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.screenshot({ path: info.outputPath(`qa-${v.name}-2-saved.png`) });
    await page.keyboard.press('Escape');
    await page.goBack();
    await page.goto('/settings');
    const sources = page.getByRole('button', { name: v.locale === 'es' ? 'Fuentes de los consejos de Bienestar' : 'Sources for Wellness tips' });
    if (!(await sources.isVisible())) await page.getByText(v.locale === 'es' ? 'Acerca de' : 'About', { exact: false }).last().click();
    await sources.click();
    await expect(page.getByTestId('tip-sources')).toBeVisible();
    await page.getByTestId('tip-sources').screenshot({ path: info.outputPath(`qa-${v.name}-3-credits.png`) });
  });
}

