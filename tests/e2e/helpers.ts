import { expect, type Page } from '@playwright/test';

export const SECTIONS = ['experience', 'projects', 'about', 'contact', 'resume'] as const;
export type Section = (typeof SECTIONS)[number];

interface GF {
  state: () => string;
  fishScreen: (s: string) => { x: number; y: number; visible: boolean } | null;
  ambientIds: () => string[];
  ambientScreen: (id: string) => { x: number; y: number; visible: boolean } | null;
}
type W = Window & { __gf: GF };

/** Collect console errors / page errors so every test can assert a clean console. */
export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return errors;
}

/** Load the lake (low quality keeps software-GL CI fast) and wait for the loader to finish. */
export async function openLake(page: Page, hash = '') {
  await page.goto(`/?q=low${hash}`);
  await expect(page.getByRole('progressbar')).toBeHidden({ timeout: 200_000 });
  await page.waitForFunction(() => !!(window as unknown as Partial<W>).__gf);
}

export const machineState = (page: Page) => page.evaluate(() => (window as unknown as W).__gf.state());

export async function waitForState(page: Page, state: string, timeout = 90_000) {
  await page.waitForFunction((s) => (window as unknown as W).__gf.state() === s, state, { timeout });
}

export const panel = (page: Page) => page.getByTestId('panel');

/** Click a section fish on the canvas (at its live screen position), retrying as it swims. */
export async function clickFish(page: Page, section: Section) {
  for (let attempt = 0; attempt < 15; attempt++) {
    const p = await page.evaluate((s) => (window as unknown as W).__gf.fishScreen(s), section);
    if (p?.visible) {
      await page.mouse.click(p.x, p.y);
      await page.waitForTimeout(300);
      if ((await machineState(page)) !== 'idle') return;
    }
    await page.waitForTimeout(400);
  }
  throw new Error(`Could not click the ${section} fish`);
}

export async function clickAnyAmbientFish(page: Page) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const pts = await page.evaluate(() => {
      const gf = (window as unknown as W).__gf;
      return gf
        .ambientIds()
        .map((id) => gf.ambientScreen(id))
        .filter((p): p is { x: number; y: number; visible: boolean } => !!p && p.visible);
    });
    for (const p of pts.slice(0, 4)) {
      await page.mouse.click(p.x, p.y);
      await page.waitForTimeout(250);
      if ((await machineState(page)) !== 'idle') return;
    }
    await page.waitForTimeout(400);
  }
  throw new Error('Could not click an ambient fish');
}

/** The always-visible "Fish caught" list at the bottom of the screen. */
export const fishList = (page: Page) => page.getByRole('navigation', { name: 'Fish caught' });
export const otherFishList = (page: Page) => page.getByRole('navigation', { name: 'Other fish to catch' });

export async function castFromList(page: Page, label: RegExp) {
  await fishList(page).getByRole('button', { name: label }).click();
}

/** Skip the running catch animation by clicking on the scene. */
export async function skip(page: Page) {
  const vp = page.viewportSize()!;
  await page.waitForTimeout(350);
  await page.mouse.click(vp.width / 2, vp.height * 0.45);
}
