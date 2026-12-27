import { expect, test } from '@playwright/test';
import { box, card, cards, isInView, lastEvent, offCentre, open, pan, settled, toggle, viewport } from './chart';
import type { Page } from '@playwright/test';

const width = async (page: Page) => (await box(card(page, 'E1'))).width;

test('emits nodeClick', async ({ page }) => {
  await open(page);
  await card(page, 'E4').locator('.kanoza-card-main').click();
  await expect(lastEvent(page)).toHaveText('nodeClick E4');
});

test('emits expandChange', async ({ page }) => {
  await open(page);
  await toggle(page, 'E4').click();
  await expect(lastEvent(page)).toHaveText('collapsed E4');
});

test('emits dataError for a duplicate and still draws the chart', async ({ page }) => {
  await open(page, 'errors=1');
  await expect(lastEvent(page)).toHaveText('dataError duplicate E1');
  await expect(cards(page)).toHaveCount(12);
});

test('collapseAll shows the roots only', async ({ page }) => {
  await open(page);
  await page.getByTestId('demo-collapse-all').click();
  await expect(cards(page)).toHaveCount(2);
});

test('focusNode expands the path and centres the node', async ({ page }) => {
  await open(page, 'depth=1');
  await page.getByTestId('demo-focus').click();
  await expect.poll(() => offCentre(page, 'E9')).toBeLessThan(3);
});

test('zooms with the buttons and the wheel', async ({ page }) => {
  await open(page);
  const fitted = await width(page);
  await page.getByTestId('kanoza-zoom-in').click();
  await expect.poll(() => width(page)).toBeGreaterThan(fitted * 1.1);
  await page.getByTestId('kanoza-zoom-out').click();
  await page.getByTestId('kanoza-zoom-out').click();
  await expect.poll(() => width(page)).toBeLessThan(fitted * 0.9);
  const zoomedOut = await width(page);
  await viewport(page).hover();
  await page.mouse.wheel(0, -300);
  await expect.poll(() => width(page)).toBeGreaterThan(zoomedOut);
});

test('pans by dragging and fits the whole chart again', async ({ page }) => {
  await open(page);
  const start = await box(card(page, 'E1'));
  await pan(page, 120, 60);
  await expect.poll(async () => Math.round((await box(card(page, 'E1'))).x - start.x)).toBe(120);
  await pan(page, 1000, 0);
  await expect.poll(() => isInView(page, 'A2')).toBe(false);
  await page.getByTestId('kanoza-fit').click();
  await settled(page);
  for (const id of ['E1', 'E2', 'E7', 'E8', 'E10', 'A1', 'A2']) expect(await isInView(page, id), id).toBe(true);
});

test('hides the toolbar with toolbar=0 and keeps the zoom buttons', async ({ page }) => {
  await open(page, 'toolbar=0');
  await expect(page.getByTestId('kanoza-toolbar')).toHaveCount(0);
  await expect(page.getByTestId('kanoza-search-input')).toHaveCount(0);
  await expect(page.getByTestId('kanoza-zoom-in')).toBeVisible();
});
