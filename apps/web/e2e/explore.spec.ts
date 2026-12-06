import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll, menu, tapCountry } from './helpers';

test.describe('Finding country pages (Phase 2 spec §5.1, §5.6)', () => {
  test('the map menu opens the country page', async ({ page, hasTouch }) => {
    await page.goto('/tr');
    await tapCountry(page, 'TR', hasTouch);
    await menu(page, 'Türkiye').getByRole('link', { name: 'Ülke sayfası' }).click();
    await expect(page).toHaveURL(/\/tr\/explore\/tr$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Türkiye' })).toBeVisible();
  });

  test('the Explore tab searches countries and lists mine', async ({ page }) => {
    await page.goto('/tr/explore');
    // Wait for hydration: typing earlier would not reach React on a slow machine.
    await page.locator('[data-loaded]').waitFor();
    await page.getByRole('searchbox', { name: 'Ülke ara' }).fill('japan');
    await page
      .getByRole('region', { name: 'Ülke ara' })
      .getByRole('link', { name: /Japonya/ })
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'Japonya' })).toBeVisible();

    const input = page.getByRole('textbox', { name: /Alınacaklar listesine ekle/ });
    await input.fill('Matcha KitKat');
    await input.press('Enter');
    await page.getByRole('link', { name: 'Keşfet' }).first().click();
    await expect(
      page.getByRole('region', { name: 'Listelerim' }).getByRole('link', { name: /Japonya/ }),
    ).toContainText('1 madde');
    await expectNoSidewaysScroll(page);
  });
});
