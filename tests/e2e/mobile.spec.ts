import { expect, test } from '@playwright/test';
import { castFromList, openLake, otherFishList, panel, skip, trackErrors, waitForState } from './helpers';

test('mobile: the lake loads, the Fish caught list works, and panels are bottom sheets', async ({ page }) => {
  const errors = trackErrors(page);
  await openLake(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Rahul Patel' })).toBeVisible();
  await castFromList(page, /opens Projects/);
  await skip(page);
  await expect(panel(page)).toHaveAttribute('data-section', 'projects');
  await page.waitForTimeout(600); // let the sheet finish sliding up
  const box = await panel(page).boundingBox();
  const vp = page.viewportSize()!;
  expect(box!.y + box!.height).toBeGreaterThan(vp.height - 2); // anchored to the bottom edge
  await page.getByRole('button', { name: /^Close/ }).click();
  await waitForState(page, 'idle');
  // The Other fish list starts tucked away on phones, and opens from its title
  const toggle = otherFishList(page).getByRole('button', { name: 'Other fish to catch' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(otherFishList(page).getByRole('button', { name: /^Muskie:/ })).toBeHidden();
  await toggle.click();
  await expect(otherFishList(page).getByRole('button', { name: /^Muskie:/ })).toBeVisible();
  expect(errors).toEqual([]);
});
