import { expect, test } from '@playwright/test';
import { box, card, cards, lastEvent, open, toggle } from './chart';

test('draws both roots with a toggle and team count on managers', async ({ page }) => {
  await open(page);
  await expect(cards(page)).toHaveCount(12);
  const [first, second] = await Promise.all([box(card(page, 'E1')), box(card(page, 'A1'))]);
  expect(Math.abs(first.y - second.y)).toBeLessThan(1);
  // Assistants are not counted; vacancies are.
  await expect(toggle(page, 'E1')).toContainText('2');
  await expect(toggle(page, 'E3')).toContainText('3');
  await expect(toggle(page, 'E8')).toHaveCount(0);
});

test('collapses and expands a branch', async ({ page }) => {
  await open(page);
  await expect(toggle(page, 'E3')).toHaveAttribute('aria-expanded', 'true');
  await toggle(page, 'E3').click();
  await expect(toggle(page, 'E3')).toHaveAttribute('aria-expanded', 'false');
  await expect(card(page, 'E5')).toHaveCount(0);
  await expect(cards(page)).toHaveCount(7);
  await expect(lastEvent(page)).toHaveText('collapsed E3');
  await toggle(page, 'E3').click();
  await expect(cards(page)).toHaveCount(12);
  await expect(lastEvent(page)).toHaveText('expanded E3');
});

test('shows as many levels as the initial depth', async ({ page }) => {
  await open(page, 'depth=1');
  await expect(cards(page)).toHaveCount(2);
  await open(page, 'depth=2');
  await expect(cards(page)).toHaveCount(6);
});

test('expands all from the toolbar', async ({ page }) => {
  await open(page, 'depth=1');
  await page.getByTestId('kanoza-expand-all').click();
  await expect(cards(page)).toHaveCount(12);
  await expect(lastEvent(page)).toContainText('expanded ');
});

test('grows downwards or to the right, as asked and as switched', async ({ page }) => {
  // Positive when the report is below its manager, negative when it is beside it.
  const downwards = async () => {
    const [manager, report] = await Promise.all([box(card(page, 'E3')), box(card(page, 'E5'))]);
    return report.y - manager.bottom > 0 && report.x - manager.right <= 0;
  };
  const rightwards = async () => {
    const [manager, report] = await Promise.all([box(card(page, 'E3')), box(card(page, 'E5'))]);
    return report.x - manager.right > 0;
  };

  await open(page);
  await expect.poll(downwards).toBe(true);
  await page.getByTestId('kanoza-orientation').click();
  await expect.poll(rightwards).toBe(true);
  await page.getByTestId('kanoza-orientation').click();
  await expect.poll(downwards).toBe(true);
  await open(page, 'orientation=horizontal');
  await expect.poll(rightwards).toBe(true);
});

test('stacks leaves when compact', async ({ page }) => {
  const leaves = () => Promise.all([box(card(page, 'E8')), box(card(page, 'E9'))]);
  await open(page);
  let [first, second] = await leaves();
  expect(Math.abs(first.y - second.y)).toBeLessThan(1);
  await open(page, 'compact=1');
  [first, second] = await leaves();
  expect(second.y).toBeGreaterThanOrEqual(first.bottom);
});

test('draws dotted lines with a legend', async ({ page }) => {
  await open(page);
  await expect(page.locator('path.kanoza-connector--dotted')).toHaveCount(3);
  await expect(page.getByTestId('kanoza-legend')).toContainText('Dotted line');
});

test('marks a vacancy', async ({ page }) => {
  await open(page);
  await expect(card(page, 'E7')).toHaveClass(/kanoza-card--vacant/);
  await expect(card(page, 'E7')).toContainText('Open position');
  await expect(card(page, 'E7').locator('.kanoza-avatar')).toHaveText('?');
});

test('places an assistant beside the manager, above the reports', async ({ page }) => {
  await open(page);
  await expect(card(page, 'E2')).toContainText('Assistant');
  await expect(card(page, 'E2')).toHaveClass(/kanoza-card--assistant/);
  const [manager, assistant, report] = await Promise.all(['E1', 'E2', 'E3'].map((id) => box(card(page, id))));
  expect(Math.abs(assistant!.y - manager!.y)).toBeLessThan(1);
  expect(assistant!.right <= manager!.x || assistant!.x >= manager!.right).toBe(true);
  expect(assistant!.bottom).toBeLessThanOrEqual(report!.y);
});

test('renders 200 nodes in under 1 s', async ({ page }) => {
  // Timed in the page, from the start of navigation to the frame after all cards are there.
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (document.querySelectorAll('.kanoza-node').length < 200) return;
      observer.disconnect();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          (window as { renderedAt?: number }).renderedAt = performance.now();
        }),
      );
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  await page.goto('/?mode=large');
  const handle = await page.waitForFunction(() => (window as { renderedAt?: number }).renderedAt);
  const renderedAt = Number(await handle.jsonValue());
  test.info().annotations.push({ type: 'render', description: `${Math.round(renderedAt)} ms` });
  expect(renderedAt).toBeLessThan(1000);
  await expect(cards(page)).toHaveCount(200);
});
