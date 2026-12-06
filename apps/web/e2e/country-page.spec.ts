import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll, openWithMarks, visited } from './helpers';

const RATINGS_KEY = 'postcards.ratings.v1';

test.describe('Country page and ratings (Phase 2 spec §5.1, §5.2)', () => {
  test('a visited country can be rated, and the rating stays after a reload', async ({ page }) => {
    await openWithMarks(page, '/tr/explore/jp', visited(['JP']));
    await expect(page.getByRole('heading', { level: 1, name: 'Japonya' })).toBeVisible();

    const shopping = page.getByRole('radiogroup', { name: /^Alışveriş/ });
    await shopping.getByRole('radio', { name: '5 puan' }).click();
    await expect(page.getByRole('radiogroup', { name: 'Alışveriş, 5 üzerinden 5' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('radiogroup', { name: 'Alışveriş, 5 üzerinden 5' })).toBeVisible();
    const stored = await page.evaluate((key) => localStorage.getItem(key), RATINGS_KEY);
    expect(JSON.parse(stored ?? '[]')).toEqual([
      expect.objectContaining({ countryCode: 'JP', scores: { shopping: 5 } }),
    ]);
    await expectNoSidewaysScroll(page);
  });

  test('a wishlist country cannot be rated until it is marked visited', async ({ page }) => {
    await openWithMarks(page, '/tr/explore/it', [
      { countryCode: 'IT', status: 'wishlist', createdAt: '2026-01-01T00:00:00.000Z' },
    ]);
    const radio = page
      .getByRole('radiogroup', { name: /^Yemek/ })
      .getByRole('radio', { name: '4 puan' });
    await expect(radio).toBeDisabled();
    await page.getByRole('button', { name: 'Gittim' }).click();
    await expect(radio).toBeEnabled();
  });

  test('an unknown country shows the not-found page', async ({ page }) => {
    // The [lang] loading screen streams the page, so the status code is already sent; the
    // not-found page is what the visitor sees.
    await page.goto('/tr/explore/zz');
    await expect(page.getByRole('heading', { name: '404' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Japonya' })).toBeHidden();
  });
});
