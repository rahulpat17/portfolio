import { expect, test } from '@playwright/test';
import {
  castFromList,
  fishList,
  otherFishList,
  clickAnyAmbientFish,
  clickFish,
  machineState,
  openLake,
  panel,
  SECTIONS,
  skip,
  trackErrors,
  waitForState,
} from './helpers';

const LABEL: Record<(typeof SECTIONS)[number], RegExp> = {
  experience: /opens Experience/,
  projects: /opens Projects/,
  about: /opens About Me/,
  contact: /opens Contact/,
  resume: /opens Resume/,
};

test.describe('the lake', () => {
  test('a fish click plays the catch, opens the right panel, and Esc closes it', async ({ page }) => {
    const errors = trackErrors(page);
    await openLake(page);
    await clickFish(page, 'projects');
    await expect(page.getByText('Click to skip')).toBeVisible();
    await waitForState(page, 'panelOpen', 120_000);
    await expect(panel(page)).toHaveAttribute('data-section', 'projects');
    await expect(page).toHaveURL(/#\/projects$/);
    await expect(page.getByRole('dialog', { name: 'Projects' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    await waitForState(page, 'idle');
    await expect(page).not.toHaveURL(/#\//);
    expect(errors).toEqual([]);
  });

  test('every section opens from the Fish caught list, and focus returns on close', async ({ page }) => {
    const errors = trackErrors(page);
    await openLake(page);
    for (const s of SECTIONS) {
      await expect(fishList(page).getByRole('button', { name: LABEL[s] })).toBeVisible();
      await castFromList(page, LABEL[s]);
      await skip(page);
      await expect(panel(page)).toHaveAttribute('data-section', s);
      await page.getByRole('button', { name: /^Close/ }).click();
      await waitForState(page, 'idle');
      await expect(fishList(page).getByRole('button', { name: LABEL[s] })).toBeFocused();
      await expect(fishList(page).getByRole('button', { name: LABEL[s] })).toHaveAccessibleName(/\(caught\)$/);
    }
    await expect(page.getByRole('status', { name: /5 of 5 species caught/ })).toBeVisible();
    await expect(page.getByText(/Daily limit/)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('deep links open panels; back and forward close and reopen them', async ({ page }) => {
    const errors = trackErrors(page);
    await openLake(page, '#/resume');
    await expect(panel(page)).toHaveAttribute('data-section', 'resume');
    await page.keyboard.press('Escape');
    await waitForState(page, 'idle');
    for (const s of ['experience', 'about', 'contact'] as const) {
      await page.evaluate((h) => (location.hash = h), `#/${s}`);
      await expect(panel(page)).toHaveAttribute('data-section', s);
      await page.goBack();
      await expect(panel(page)).toBeHidden();
      await waitForState(page, 'idle');
    }
    await page.goForward();
    await expect(panel(page)).toHaveAttribute('data-section', 'contact');
    expect(errors).toEqual([]);
  });

  test('a deep link that arrives during a release opens once the fish is back in the water', async ({ page }) => {
    const errors = trackErrors(page);
    await openLake(page, '#/about');
    await expect(panel(page)).toHaveAttribute('data-section', 'about');
    await expect(page.getByText('Hi, my name is Rahul!')).toBeVisible();
    await page.getByRole('button', { name: /^Close/ }).click();
    await page.evaluate(() => (location.hash = '#/resume'));
    await expect(panel(page)).toHaveAttribute('data-section', 'resume', { timeout: 60_000 });
    await expect(page.getByRole('link', { name: 'View profile ↗' })).toHaveAttribute('href', 'https://github.com/rahulpat17');
    await expect(page.getByRole('link', { name: 'View portfolio ↗' })).toHaveAttribute('href', /portfolio\.pdf$/);
    await expect(page.getByRole('link', { name: /backtest-sandbox/ })).toHaveAttribute('href', 'https://github.com/rahulpat17/backtest-sandbox');
    await expect(page.getByRole('link', { name: /car_tracking_drone/ })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('toggling the time of day mid-animation never breaks the sequence', async ({ page }) => {
    const errors = trackErrors(page);
    await openLake(page);
    await castFromList(page, LABEL.experience);
    const radios = page.getByRole('radiogroup', { name: 'Time of day' });
    for (const label of ['Night', 'Day', 'Dusk', 'Night', 'Dusk']) {
      await radios.getByRole('radio', { name: label }).click();
      await page.waitForTimeout(120);
    }
    expect(await machineState(page)).not.toBe('idle');
    await waitForState(page, 'panelOpen', 120_000);
    await expect(panel(page)).toHaveAttribute('data-section', 'experience');
    await expect(page.locator('html')).toHaveAttribute('data-tod', 'dusk');
    expect(errors).toEqual([]);
  });

  test('rapid clicking produces exactly one catch and no stuck state', async ({ page }) => {
    const errors = trackErrors(page);
    await openLake(page);
    await clickFish(page, 'about');
    for (let i = 0; i < 8; i++) await page.mouse.click(300 + i * 40, 400, { delay: 10 });
    await waitForState(page, 'panelOpen');
    await expect(panel(page)).toHaveCount(1);
    await expect(panel(page)).toHaveAttribute('data-section', 'about');
    await page.getByRole('button', { name: /^Close/ }).click();
    await page.mouse.click(640, 400); // a click during the release must not break anything
    await waitForState(page, 'idle');
    expect(errors).toEqual([]);
  });

  test('every background species is listed and can be caught from the Other fish list', async ({ page }) => {
    const errors = trackErrors(page);
    await openLake(page);
    const list = otherFishList(page);
    const names = ['Common Carp', 'Smallmouth Bass', 'Longnose Gar', 'Yellow Perch', 'Bluegill', 'Muskie', 'Lake Trout', 'King Salmon'];
    for (const n of names) await expect(list.getByRole('button', { name: new RegExp(`^${n}: catch and release`) })).toBeVisible();
    for (const n of ['Muskie', 'King Salmon']) {
      await list.getByRole('button', { name: new RegExp(`^${n}:`) }).click();
      await expect(page.getByText(`${n} · caught & released`)).toBeVisible({ timeout: 90_000 });
      await waitForState(page, 'idle');
      await expect(list.getByRole('button', { name: new RegExp(`^${n}:`) })).toHaveAccessibleName(/\(caught\)$/);
    }
    await expect(page.getByRole('status', { name: /2 of 8 other fish caught/ })).toBeVisible();
    await expect(panel(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('an ambient fish gives a catch-and-release fact, never a panel', async ({ page }) => {
    const errors = trackErrors(page);
    await openLake(page);
    await clickAnyAmbientFish(page);
    await expect(page.getByText(/caught & released/)).toBeVisible({ timeout: 90_000 });
    await waitForState(page, 'idle');
    await expect(panel(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe('accessibility & fallbacks', () => {
  test('reduced motion skips the cast and opens the panel straight away', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = trackErrors(page);
    await openLake(page);
    await castFromList(page, LABEL.contact);
    await expect(panel(page)).toHaveAttribute('data-section', 'contact', { timeout: 3_000 });
    await expect(page.getByRole('button', { name: 'Copy email' })).toBeVisible();
    await expect(page.getByRole('link', { name: /@rahulpat17/ })).toHaveAttribute('href', 'https://x.com/rahulpat17');
    expect(errors).toEqual([]);
  });

  test('hidden fish buttons give keyboard and screen-reader access', async ({ page }) => {
    await openLake(page);
    await page.getByRole('button', { name: /Cast for the Lake Sturgeon/ }).focus();
    await page.keyboard.press('Enter');
    await skip(page);
    await expect(panel(page)).toHaveAttribute('data-section', 'resume');
    await expect(page.getByRole('link', { name: 'Download PDF' })).toBeVisible();
  });

  test('Quick View is plain, complete, and works without WebGL', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/quick/');
    await expect(page.getByRole('heading', { level: 1, name: 'Rahul Patel' })).toBeVisible();
    for (const h of ['Experience', 'Projects', 'Technical skills']) await expect(page.getByRole('heading', { name: h })).toBeVisible();
    await expect(page.getByText('Harbinger Motors').first()).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);
    await page.goto('/?lite');
    await expect(page.getByRole('heading', { level: 1, name: 'Rahul Patel' })).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
