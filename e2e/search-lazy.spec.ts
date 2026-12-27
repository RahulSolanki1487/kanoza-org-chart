import { expect, test } from '@playwright/test';
import { card, cards, offCentre, open, toggle } from './chart';
import type { Page } from '@playwright/test';

const input = (page: Page) => page.getByTestId('kanoza-search-input');
const result = (page: Page, id: string) => page.getByTestId(`kanoza-search-result-${id}`);

test('finds a hidden person, expands the path and centres the card', async ({ page }) => {
  await open(page, 'depth=1');
  await input(page).fill('tariq');
  await result(page, 'E9').click();
  await expect(card(page, 'E9')).toHaveClass(/kanoza-card--match/);
  await expect.poll(() => offCentre(page, 'E9')).toBeLessThan(3);
  await expect(result(page, 'E9')).toBeHidden();
});

test('searches by department and says when nothing matches', async ({ page }) => {
  await open(page);
  await input(page).fill('design');
  await expect(result(page, 'E6')).toBeVisible();
  await expect(card(page, 'E6')).toHaveClass(/kanoza-card--match/);
  await input(page).fill('zzzz');
  await expect(page.getByTestId('kanoza-search-message')).toHaveText('No matches');
  await expect(page.locator('.kanoza-card--match')).toHaveCount(0);
});

test('loads children on expand', async ({ page }) => {
  await open(page, 'mode=lazy&latency=1500');
  await expect(cards(page)).toHaveCount(4);
  await toggle(page, 'L3').click();
  await expect(card(page, 'L3')).toHaveClass(/kanoza-card--loading/);
  await expect(card(page, 'L5')).toBeVisible();
  await expect(card(page, 'L6')).toBeVisible();
  await expect(card(page, 'L3')).not.toHaveClass(/kanoza-card--loading/);
});

test('shows a failed load and retries it', async ({ page }) => {
  await open(page, 'mode=lazy&fail=L3&latency=50');
  await toggle(page, 'L3').click();
  await expect(page.getByTestId('kanoza-load-failed-L3')).toBeVisible();
  await expect(card(page, 'L5')).toHaveCount(0);
  await toggle(page, 'L3').click();
  await expect(card(page, 'L5')).toBeVisible();
  await expect(page.getByTestId('kanoza-load-failed-L3')).toHaveCount(0);
});

test('loads every level on expand all', async ({ page }) => {
  await open(page, 'mode=lazy&latency=50');
  await page.getByTestId('kanoza-expand-all').click();
  await expect(cards(page)).toHaveCount(9);
});

test('searches unloaded people and shows the path to the match', async ({ page }) => {
  await open(page, 'mode=lazy&latency=300');
  await input(page).fill('owen');
  await expect(page.getByTestId('kanoza-search-message')).toHaveText('Searching…');
  await result(page, 'L9').click();
  await expect(card(page, 'L9')).toHaveClass(/kanoza-card--match/);
  await expect(card(page, 'L5')).toBeVisible();
  // The other reports of the managers on the path are loaded too.
  await expect(card(page, 'L8')).toBeVisible();
  await expect(card(page, 'L6')).toBeVisible();
  await expect.poll(() => offCentre(page, 'L9')).toBeLessThan(3);
});
