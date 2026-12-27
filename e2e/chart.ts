// What every demo shows, reached through the query in demos/shared/scenario.ts and the
// test ids and `kanoza-` classes that all wrappers share.
import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

export const card = (page: Page, id: string): Locator => page.getByTestId(`kanoza-node-${id}`);
export const cards = (page: Page): Locator => page.locator('[data-testid^="kanoza-node-"]');
export const toggle = (page: Page, id: string): Locator => page.getByTestId(`kanoza-toggle-${id}`);
export const details = (page: Page): Locator => page.getByTestId('kanoza-details');
export const lastEvent = (page: Page): Locator => page.getByTestId('demo-event');
export const viewport = (page: Page): Locator => page.getByTestId('kanoza-viewport');

/** Opens a scenario, such as `depth=1&mode=lazy`, and waits until the chart stands still. */
export async function open(page: Page, query = ''): Promise<void> {
  await page.goto(`/?${query}`);
  await expect(cards(page).first()).toBeVisible();
  await settled(page);
}

/** Waits until no card and no pan or zoom has changed for a few frames. */
export async function settled(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let last = '';
        let same = 0;
        const check = () => {
          const now = [...document.querySelectorAll<HTMLElement>('.kanoza-stage, .kanoza-node')]
            .map((element) => element.style.transform)
            .join();
          same = now === last ? same + 1 : 0;
          last = now;
          if (same >= 5) resolve();
          else requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
      }),
  );
}

export async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error(`Not visible: ${locator}`);
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
}

/** How far the middle of a card is from the middle of the chart, in pixels. */
export async function offCentre(page: Page, id: string): Promise<number> {
  const [node, view] = await Promise.all([box(card(page, id)), box(viewport(page))]);
  return Math.hypot(
    node.x + node.width / 2 - (view.x + view.width / 2),
    node.y + node.height / 2 - (view.y + view.height / 2),
  );
}

/** Whether the whole card is inside the chart area. */
export async function isInView(page: Page, id: string): Promise<boolean> {
  const [node, view] = await Promise.all([box(card(page, id)), box(viewport(page))]);
  return node.x >= view.x && node.y >= view.y && node.right <= view.right && node.bottom <= view.bottom;
}

/** Drags the chart, starting in its empty top left corner. */
export async function pan(page: Page, dx: number, dy: number): Promise<void> {
  const view = await box(viewport(page));
  await page.mouse.move(view.x + 4, view.y + 4);
  await page.mouse.down();
  await page.mouse.move(view.x + 4 + dx, view.y + 4 + dy, { steps: 5 });
  await page.mouse.up();
}
