import { expect, test } from '@playwright/test';
import { castFromTackleBox, openLake, panel, skip, trackErrors, waitForState } from './helpers';

test('mobile: the lake loads, the tackle box works, and panels are bottom sheets', async ({ page }) => {
  const errors = trackErrors(page);
  await openLake(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Rahul Patel' })).toBeVisible();
  await castFromTackleBox(page, /^Projects/);
  await skip(page);
  await expect(panel(page)).toHaveAttribute('data-section', 'projects');
  await page.waitForTimeout(600); // let the sheet finish sliding up
  const box = await panel(page).boundingBox();
  const vp = page.viewportSize()!;
  expect(box!.y + box!.height).toBeGreaterThan(vp.height - 2); // anchored to the bottom edge
  await page.getByRole('button', { name: /^Close/ }).click();
  await waitForState(page, 'idle');
  expect(errors).toEqual([]);
});
