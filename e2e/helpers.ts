/** Finishes onboarding after the mascot step, with or without the optional sync step. */
export async function finishOnboarding(page: import('@playwright/test').Page, shot?: string) {
  const plant = page.getByRole('button', { name: 'Plant my flower' });
  if (await plant.isVisible()) await plant.click();
  else {
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('heading', { name: 'Keep your garden in sync?' }).waitFor();
    if (shot) await page.screenshot({ path: shot, fullPage: true });
    await page.getByRole('button', { name: 'Not now, keep it on this device' }).click();
  }
  await skipFirstTour(page);
}

/** A new user's first visit opens the guided tour by itself: skip it (as a person could). */
export async function skipFirstTour(page: import('@playwright/test').Page) {
  const tour = page.getByRole('dialog', { name: 'Petalli guided tour' });
  await tour.waitFor({ timeout: 5000 });
  await tour.getByRole('button', { name: 'Skip tour' }).click();
  await tour.waitFor({ state: 'detached' });
}
