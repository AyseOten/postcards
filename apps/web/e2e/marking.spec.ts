import { expect, test } from '@playwright/test';
import {
  expectNoSidewaysScroll,
  mapReady,
  menu,
  openWithMarks,
  storedMarks,
  tapCountry,
} from './helpers';

test.describe('Marking on the map (SPEC.md §5.1)', () => {
  test('a tap opens the menu with nothing selected and marks nothing', async ({
    page,
    hasTouch,
  }) => {
    await page.goto('/tr');
    await tapCountry(page, 'TR', hasTouch);
    const turkey = menu(page, 'Türkiye');
    await expect(turkey).toBeVisible();
    await expect(turkey.getByRole('button', { pressed: true })).toHaveCount(0);
    expect(await storedMarks(page)).toEqual([]);
  });

  test('a tap elsewhere only closes the menu (first phone test)', async ({ page, hasTouch }) => {
    await page.goto('/tr');
    await tapCountry(page, 'TR', hasTouch);
    await expect(menu(page, 'Türkiye')).toBeVisible();
    await tapCountry(page, 'EG', hasTouch);
    await expect(menu(page, 'Türkiye')).toBeHidden();
    await expect(menu(page, 'Mısır')).toBeHidden();
    expect(await storedMarks(page)).toEqual([]);
  });

  test('choosing a status marks the country, keeps it after a reload, and can be undone', async ({
    page,
    hasTouch,
  }) => {
    await openWithMarks(page, '/tr', [
      { countryCode: 'FR', status: 'visited', createdAt: '2024-01-01T00:00:00.000Z' },
    ]);
    await tapCountry(page, 'TR', hasTouch);
    await menu(page, 'Türkiye').getByRole('button', { name: 'Yaşadım' }).click();
    await expect(page.getByText('Türkiye · Yaşadım')).toBeVisible();
    expect(await storedMarks(page)).toEqual(['FR:visited', 'TR:lived']);

    await page.reload();
    const summary = page.getByRole('region', { name: 'Seyahat özetin' });
    await expect(summary).toContainText('2');

    await tapCountry(page, 'TR', hasTouch);
    await menu(page, 'Türkiye').getByRole('button', { name: 'Yaşadım' }).click();
    expect(await storedMarks(page)).toEqual(['FR:visited']);
    await page.getByRole('button', { name: 'Geri al' }).click();
    await expect.poll(() => storedMarks(page)).toEqual(['FR:visited', 'TR:lived']);
  });

  test('names appear as the map is zoomed in, never at the start', async ({ page }) => {
    await page.goto('/tr');
    await mapReady(page);
    const names = page.locator('svg[data-map="flat"] g[data-labels] text[data-show]');
    await expect(names).toHaveCount(0);
    for (let i = 0; i < 2; i += 1) await page.getByRole('button', { name: 'Yakınlaştır' }).click();
    await expect.poll(() => names.count()).toBeGreaterThan(5);
  });

  test('no page scrolls sideways', async ({ page }) => {
    for (const path of ['/tr', '/tr/passport', '/tr/friends', '/en']) {
      await page.goto(path);
      await expectNoSidewaysScroll(page);
    }
  });
});

test.describe('Zoom (SPEC.md §5.1)', () => {
  test('zooms deep enough for the smallest countries before the + button stops', async ({
    page,
  }) => {
    await page.goto('/tr');
    await mapReady(page);
    const zoomIn = page.getByRole('button', { name: 'Yakınlaştır' });
    let clicks = 0;
    while (clicks < 20 && (await zoomIn.isEnabled())) {
      await zoomIn.click();
      clicks += 1;
    }
    // From the start view to the deepest zoom (24×) takes several steps, not two or three.
    expect(clicks).toBeGreaterThanOrEqual(6);
    const zoom = await page
      .locator('[data-mode="flat"]')
      .evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--zoom')));
    expect(zoom).toBeGreaterThan(23.9);
  });
});
