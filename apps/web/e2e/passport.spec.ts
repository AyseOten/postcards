import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll, openWithMarks, visited } from './helpers';

test.describe('Pasaport (SPEC.md §5.5, 2026-12-09 design)', () => {
  test('stamps, the completed collection and the full list come from the marks', async ({
    page,
  }) => {
    await openWithMarks(
      page,
      '/tr/passport',
      visited(['TR', 'IT', 'DE', 'FR', 'ES', 'GR', 'PT', 'NO', 'JP', 'EG', 'US']),
    );
    // Slow WebKit on CI: wait until the marks are read before counting the stamps.
    await page.locator('[data-loaded]').first().waitFor();
    await expect(page.getByRole('heading', { name: 'Damgalar · 11' })).toBeVisible({
      timeout: 15_000,
    });
    const collections = page.getByRole('region', { name: 'Koleksiyonlar' });
    await expect(collections).toContainText('İlk 10 Ülke');
    await expect(collections).not.toContainText('Schengen');
    await collections.getByRole('button', { name: /Tüm koleksiyonlar/ }).click();
    await expect(collections).toContainText('Schengen');
    await expectNoSidewaysScroll(page);
  });

  test('the home currency is kept after a reload, and the language switch keeps the page', async ({
    page,
  }) => {
    await page.goto('/tr/passport');
    const currency = page.getByRole('combobox', { name: 'Ana para birimi' });
    await currency.selectOption('EUR');
    await page.reload();
    await expect(page.getByRole('combobox', { name: 'Ana para birimi' })).toHaveValue('EUR');
    await page.getByRole('link', { name: 'English', exact: true }).click();
    await expect(page).toHaveURL(/\/en\/passport$/);
  });
});

test('the header gear opens the settings card from any page (2026-12-09)', async ({ page }) => {
  await page.goto('/tr/trips');
  await page.getByRole('link', { name: 'Ayarlar', exact: true }).click();
  await expect(page).toHaveURL(/\/tr\/passport#account$/);
  // The card is "Hesap ve ayarlar" with accounts and "Ayarlar" without (CI has no keys).
  await expect(page.locator('#account')).toBeInViewport();
});
