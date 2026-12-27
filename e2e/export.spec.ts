import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { Download, Page } from '@playwright/test';
import { cards, open, pan, settled } from './chart';

async function exportAs(page: Page, format: 'png' | 'pdf'): Promise<{ name: string; file: Buffer }> {
  await page.getByTestId('kanoza-export-format').selectOption(format);
  const waiting: Promise<Download> = page.waitForEvent('download', { timeout: 60_000 });
  await page.getByTestId('kanoza-export').click();
  const download = await waiting;
  const path = await download.path();
  // A virus scanner can hold a new download for a moment, which Windows reports as EPERM.
  let file = Buffer.alloc(0);
  await expect(async () => {
    file = await readFile(path);
  }).toPass();
  return { name: download.suggestedFilename(), file };
}

/** Width and height from the PNG header. */
function pngSize(file: Buffer): { width: number; height: number } {
  expect(file.subarray(1, 4).toString()).toBe('PNG');
  return { width: file.readUInt32BE(16), height: file.readUInt32BE(20) };
}

/** The size of all cards in layout pixels, whatever the zoom. */
const chartSize = (page: Page) =>
  page.evaluate(() => {
    const nodes = [...document.querySelectorAll<HTMLElement>('.kanoza-stage .kanoza-node')];
    const scale = nodes[0]!.getBoundingClientRect().width / nodes[0]!.offsetWidth;
    const boxes = nodes.map((node) => node.getBoundingClientRect());
    return {
      width: (Math.max(...boxes.map((b) => b.right)) - Math.min(...boxes.map((b) => b.left))) / scale,
      height: (Math.max(...boxes.map((b) => b.bottom)) - Math.min(...boxes.map((b) => b.top))) / scale,
    };
  });

const stageState = (page: Page) => page.locator('.kanoza-orgchart').evaluate((chart) => chart.innerHTML);

test('exports the whole chart as PNG, whatever the pan and zoom, and leaves the view alone', async ({ page }) => {
  await open(page);
  const chart = await chartSize(page);
  await page.getByTestId('kanoza-zoom-in').click();
  await page.getByTestId('kanoza-zoom-in').click();
  await pan(page, 300, 200);
  await settled(page);
  const before = await stageState(page);
  const { name, file } = await exportAs(page, 'png');
  expect(name).toBe('org-chart.png');
  await test.info().attach('org-chart.png', { body: file, contentType: 'image/png' });
  const size = pngSize(file);
  expect(size.width).toBeGreaterThanOrEqual(chart.width * 2);
  expect(size.height).toBeGreaterThanOrEqual(chart.height * 2);
  expect(file.length).toBeGreaterThan(20_000);
  await expect(page.getByTestId('kanoza-export')).toBeEnabled();
  expect((await stageState(page)).replace(/<option[^>]*>/g, '')).toBe(before.replace(/<option[^>]*>/g, ''));
});

test('exports a PDF', async ({ page }) => {
  await open(page);
  const { name, file } = await exportAs(page, 'pdf');
  expect(name).toBe('org-chart.pdf');
  expect(file.subarray(0, 5).toString()).toBe('%PDF-');
  expect(file.length).toBeGreaterThan(10_000);
});

test('scales a 200 node chart down to fit a canvas', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page, 'mode=large');
  await expect(cards(page)).toHaveCount(200);
  const chart = await chartSize(page);
  const size = pngSize((await exportAs(page, 'png')).file);
  expect(size.width).toBeLessThanOrEqual(16_384);
  expect(size.width * size.height).toBeLessThanOrEqual(16_777_216 * 1.01);
  // Nothing is cut off or stretched: the picture is the chart and 24px of padding around it.
  const padded = (chart.width + 48) / (chart.height + 48);
  expect(Math.abs(size.width / size.height / padded - 1)).toBeLessThan(0.02);
});

test('keeps going when a photo cannot be read', async ({ page }) => {
  await page.route('https://photos.invalid/**', (route) => route.abort());
  await open(page);
  await page.locator('.kanoza-avatar').first().evaluate((avatar) => {
    const image = document.createElement('img');
    image.src = 'https://photos.invalid/a.png';
    avatar.replaceChildren(image);
  });
  expect(pngSize((await exportAs(page, 'png')).file).width).toBeGreaterThan(400);
});
