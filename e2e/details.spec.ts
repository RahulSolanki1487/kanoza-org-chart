import { expect, test } from '@playwright/test';
import { box, card, details, open, pan, settled, viewport } from './chart';
import type { Page } from '@playwright/test';

async function select(page: Page, id: string): Promise<void> {
  await card(page, id).locator('.kanoza-card-main').click();
  await expect(details(page)).toBeVisible();
}

const field = (page: Page, key: string) => page.getByTestId(`kanoza-field-${key}`);
const nativeView = (page: Page) => page.getByTestId('demo-native-detail');
const htmlView = (page: Page) => page.getByTestId('demo-html-detail');

test('shows the standard fields in a side panel and closes', async ({ page }) => {
  await open(page);
  await select(page, 'E3');
  await expect(details(page)).toHaveAttribute('data-detail-mode', 'panel');
  await expect(details(page)).toContainText('Mira Okafor');
  await expect(field(page, 'manager')).toContainText('Avery Stone');
  await expect(field(page, 'employeeId')).toContainText('KZ-1003');
  await expect(field(page, 'email').getByRole('link')).toHaveAttribute('href', 'mailto:mira.okafor.e3@example.com');
  await expect(field(page, 'phone').getByRole('link')).toHaveAttribute('href', /^tel:/);
  await expect(card(page, 'E3')).toHaveClass(/kanoza-card--selected/);
  const [panel, view] = await Promise.all([box(details(page)), box(viewport(page))]);
  expect(panel.x).toBeGreaterThanOrEqual(view.right - 1);
  await page.getByTestId('kanoza-details-close').click();
  await expect(details(page)).toHaveCount(0);
  await expect(card(page, 'E3')).not.toHaveClass(/kanoza-card--selected/);
});

test('shows a popover beside the card', async ({ page }) => {
  await open(page, 'detail=popover');
  await select(page, 'E3');
  await expect(details(page)).toHaveAttribute('data-detail-mode', 'popover');
  await settled(page);
  const [popover, node, view] = await Promise.all([box(details(page)), box(card(page, 'E3')), box(viewport(page))]);
  expect(popover.x >= node.right || popover.right <= node.x).toBe(true);
  expect(popover.x).toBeGreaterThanOrEqual(view.x);
  expect(popover.right).toBeLessThanOrEqual(view.right);
});

test('shows the details inside the card', async ({ page }) => {
  await open(page, 'detail=inline');
  await select(page, 'E3');
  await expect(card(page, 'E3').getByTestId('kanoza-details')).toHaveAttribute('data-detail-mode', 'inline');
  await expect(field(page, 'manager')).toContainText('Avery Stone');
  // The layout makes room for the taller card.
  await expect.poll(async () => (await box(card(page, 'E5'))).y - (await box(card(page, 'E3'))).bottom).toBeGreaterThan(0);
  await page.getByTestId('kanoza-details-close').click();
  await expect(details(page)).toHaveCount(0);
});

test('shows only the configured fields', async ({ page }) => {
  await open(page, 'fields=custom');
  await select(page, 'E3');
  await expect(page.locator('.kanoza-details-row')).toHaveCount(3);
  await expect(page.locator('.kanoza-details-row dt')).toHaveText(['Role', 'Reports to', 'Email']);
});

test('ignores custom templates while the flag is off', async ({ page }) => {
  await open(page, 'custom=0&template=both');
  await select(page, 'E3');
  await expect(field(page, 'email')).toBeVisible();
  await expect(nativeView(page)).toHaveCount(0);
  await expect(htmlView(page)).toHaveCount(0);
});

for (const [template, shown, hidden] of [
  ['both', nativeView, htmlView],
  ['native', nativeView, htmlView],
  ['html', htmlView, nativeView],
] as const) {
  test(`uses the custom template with template=${template}`, async ({ page }) => {
    await open(page, `custom=1&template=${template}`);
    await select(page, 'E3');
    await expect(shown(page)).toContainText('Mira Okafor');
    await expect(shown(page)).toContainText('VP Engineering');
    await expect(hidden(page)).toHaveCount(0);
    await expect(field(page, 'email')).toHaveCount(0);
  });
}

for (const query of ['custom=1&template=html', 'custom=1&template=native', 'custom=0']) {
  test(`shows markup in the data as text with ${query}`, async ({ page }) => {
    // No quotes or backslashes, so that it can replace a name inside any string literal of the bundle.
    const hostile = '<img src=x onerror=window.injected=1>';
    await page.route(/\.js(\?|$)/, async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replaceAll('Mira Okafor', hostile) });
    });
    await open(page, query);
    await expect(card(page, 'E3')).toContainText(hostile);
    await select(page, 'E3');
    await expect(details(page)).toContainText(hostile);
    await expect(page.locator('.kanoza-orgchart img')).toHaveCount(0);
    expect(await page.evaluate(() => (window as { injected?: number }).injected)).toBeUndefined();
  });
}

test.describe('at phone width', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  for (const mode of ['panel', 'popover']) {
    test(`shows ${mode} details as a bottom sheet`, async ({ page }) => {
      await open(page, `detail=${mode}`);
      await page.getByTestId('demo-focus').click();
      await settled(page);
      await select(page, 'E9');
      await settled(page);
      const [sheet, view] = await Promise.all([box(details(page)), box(viewport(page))]);
      expect(Math.abs(sheet.width - view.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(sheet.bottom - view.bottom)).toBeLessThanOrEqual(1);
      expect(sheet.height).toBeLessThan(view.height);
    });

    test(`keeps the selected card above the ${mode} bottom sheet`, async ({ page }) => {
      await open(page, `detail=${mode}`);
      await page.getByTestId('demo-focus').click();
      await settled(page);
      // Move the card to the bottom of the chart, where the sheet will be.
      const [start, view] = await Promise.all([box(card(page, 'E9')), box(viewport(page))]);
      await pan(page, 0, view.bottom - 24 - start.bottom);
      await settled(page);
      const before = await box(card(page, 'E9'));
      await select(page, 'E9');
      await settled(page);
      const [node, sheet] = await Promise.all([box(card(page, 'E9')), box(details(page))]);
      // Without a pan the sheet would have covered it.
      expect(before.bottom).toBeGreaterThan(sheet.y);
      expect(node.bottom).toBeLessThanOrEqual(sheet.y);
      expect(node.y).toBeGreaterThanOrEqual(view.y);
    });
  }
});

test('shows initials for a photo that cannot be loaded, on the card and in the panel', async ({ page }) => {
  await page.route('https://photos.invalid/**', (route) => route.abort());
  await open(page, 'photos=1');
  const avatar = card(page, 'E3').locator('.kanoza-avatar');
  await expect(avatar).toHaveText('MO');
  await expect(avatar.locator('img')).toHaveCount(0);
  await select(page, 'E3');
  await expect(details(page).locator('.kanoza-avatar')).toHaveText('MO');
  await expect(details(page).locator('img')).toHaveCount(0);
  // A photo that does load stays.
  await expect(card(page, 'E5').locator('img')).toHaveJSProperty('naturalWidth', 40);
});
