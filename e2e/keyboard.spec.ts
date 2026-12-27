import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { card, cards, details, isInView, open, pan, settled, toggle, viewport } from './chart';

const item = (page: Page, id: string) => card(page, id).getByRole('treeitem');
const items = (page: Page) => page.getByRole('treeitem');
const tabStops = (page: Page) => page.locator('[role="treeitem"][tabindex="0"]');

/** Gives a card the focus as the keyboard would, by way of the first one. */
async function focusFirst(page: Page): Promise<void> {
  await page.getByTestId('kanoza-export').focus();
  await page.keyboard.press('Tab');
}

async function press(page: Page, key: string, focused: string): Promise<void> {
  await page.keyboard.press(key);
  await expect(item(page, focused)).toBeFocused();
}

test('describes the cards as a tree', async ({ page }) => {
  await open(page);
  // The stage has no size of its own, so it counts as hidden to Playwright.
  await expect(page.getByRole('tree', { name: 'Organisation chart' })).toHaveCount(1);
  await expect(items(page)).toHaveCount(12);
  await expect(item(page, 'E1')).toHaveAttribute('aria-level', '1');
  await expect(item(page, 'E1')).toHaveAttribute('aria-posinset', '1');
  await expect(item(page, 'E1')).toHaveAttribute('aria-setsize', '2');
  await expect(item(page, 'E1')).toHaveAttribute('aria-expanded', 'true');
  await expect(item(page, 'E1')).toHaveAttribute('aria-selected', 'false');
  await expect(item(page, 'E8')).not.toHaveAttribute('aria-expanded');
});

test('has one tab stop, with a visible focus ring', async ({ page }) => {
  await open(page);
  await expect(tabStops(page)).toHaveCount(1);
  await focusFirst(page);
  await expect(item(page, 'E1')).toBeFocused();
  await expect(item(page, 'E1')).toHaveCSS('outline-style', 'solid');
  await expect(item(page, 'E1')).toHaveCSS('outline-width', '3px');
  await press(page, 'ArrowDown', 'E2');
  await expect(tabStops(page)).toHaveCount(1);
  await expect(item(page, 'E2')).toHaveAttribute('tabindex', '0');
  // Out of the tree and back again.
  await page.keyboard.press('Tab');
  await expect(item(page, 'E2')).not.toBeFocused();
  await press(page, 'Shift+Tab', 'E2');
});

test('moves with the arrows, Home and End', async ({ page }) => {
  await open(page);
  await focusFirst(page);
  await press(page, 'ArrowDown', 'E2');
  await press(page, 'ArrowRight', 'E3');
  await press(page, 'ArrowDown', 'E5');
  // E5 has reports, so the way up first collapses it.
  await press(page, 'ArrowUp', 'E5');
  await expect(item(page, 'E5')).toHaveAttribute('aria-expanded', 'false');
  await press(page, 'ArrowUp', 'E3');
  await press(page, 'ArrowLeft', 'E2');
  await press(page, 'ArrowUp', 'E1');
  await press(page, 'ArrowRight', 'A1');
  await press(page, 'Home', 'E1');
  await page.keyboard.press('End');
  await expect(items(page).last()).toBeFocused();
});

test('collapses and expands with the arrows', async ({ page }) => {
  await open(page);
  await focusFirst(page);
  await press(page, 'ArrowDown', 'E2');
  await press(page, 'ArrowRight', 'E3');
  await press(page, 'ArrowUp', 'E3');
  await expect(item(page, 'E3')).toHaveAttribute('aria-expanded', 'false');
  await expect(cards(page)).toHaveCount(7);
  await press(page, 'ArrowDown', 'E3');
  await expect(item(page, 'E3')).toHaveAttribute('aria-expanded', 'true');
  await expect(cards(page)).toHaveCount(12);
});

test('turns the arrows with a horizontal chart', async ({ page }) => {
  await open(page, 'orientation=horizontal');
  await focusFirst(page);
  await press(page, 'ArrowRight', 'E2');
  await press(page, 'ArrowDown', 'E3');
  await press(page, 'ArrowLeft', 'E3');
  await expect(item(page, 'E3')).toHaveAttribute('aria-expanded', 'false');
  await press(page, 'ArrowLeft', 'E1');
});

test('loads children with the arrow keys', async ({ page }) => {
  await open(page, 'mode=lazy&latency=0');
  await focusFirst(page);
  const closed = page.locator('[role="treeitem"][aria-expanded="false"]').first();
  const id = (await closed.getAttribute('data-node-id'))!;
  await item(page, id).focus();
  await press(page, 'ArrowDown', id);
  await expect(item(page, id)).toHaveAttribute('aria-expanded', 'true');
});

for (const mode of ['panel', 'popover', 'inline']) {
  for (const key of ['Enter', 'Space']) {
    test(`opens ${mode} details with ${key} and closes them with Escape`, async ({ page }) => {
      await open(page, `detail=${mode}`);
      await focusFirst(page);
      await press(page, 'ArrowDown', 'E2');
      await press(page, key, 'E2');
      await expect(details(page)).toBeVisible();
      await expect(item(page, 'E2')).toHaveAttribute('aria-selected', 'true');
      await page.getByTestId('kanoza-details-close').focus();
      await press(page, 'Escape', 'E2');
      await expect(details(page)).toHaveCount(0);
    });
  }
}

test('closes with Escape after a click that did not focus the button, and returns the focus', async ({ page }) => {
  await open(page);
  // As Safari and Firefox on macOS do.
  await page.evaluate(() => document.addEventListener('mousedown', (event) => event.preventDefault(), true));
  await item(page, 'E3').click();
  await expect(details(page)).toBeVisible();
  await press(page, 'Escape', 'E3');
  await expect(details(page)).toHaveCount(0);
  await item(page, 'E3').click();
  await page.getByTestId('kanoza-details-close').click();
  await expect(item(page, 'E3')).toBeFocused();
});

test('pans the focused card into view', async ({ page }) => {
  await open(page);
  await focusFirst(page);
  const view = (await viewport(page).boundingBox())!;
  await pan(page, view.width - 40, view.height - 40);
  await settled(page);
  expect(await isInView(page, 'E1')).toBe(false);
  await item(page, 'E1').focus();
  await page.keyboard.press('Home');
  await expect.poll(() => isInView(page, 'E1')).toBe(true);
  for (let step = 0; step < 4; step++) await page.getByTestId('kanoza-zoom-in').click();
  await item(page, 'E1').focus();
  await page.keyboard.press('End');
  await settled(page);
  const id = (await page.locator('[role="treeitem"]:focus').getAttribute('data-node-id'))!;
  await expect.poll(() => isInView(page, id)).toBe(true);
});

test('keeps a tab stop when the focused card is hidden', async ({ page }) => {
  await open(page);
  await item(page, 'E5').focus();
  await toggle(page, 'E3').click();
  await expect(item(page, 'E3')).toHaveAttribute('tabindex', '0');
  await expect(tabStops(page)).toHaveCount(1);
});

test('uses the dark theme when asked to', async ({ page }) => {
  await open(page, 'theme=dark');
  await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark');
  await expect(item(page, 'E1').locator('..')).toHaveCSS('background-color', 'rgb(43, 48, 53)');
});
