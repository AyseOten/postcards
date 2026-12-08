import { expect, test } from '@playwright/test';

test.describe('Settings (SPEC.md §5.14)', () => {
  test('dark mode stays dark after switching the language', async ({ page }) => {
    await page.goto('/tr/passport');
    await page
      .locator('[data-loaded]')
      .first()
      .waitFor()
      .catch(() => {});
    // The theme is switched with the header's sun/moon button (2026-12-08 design).
    await page.getByRole('button', { name: 'Gece moduna geç' }).first().click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.getByRole('link', { name: 'English', exact: true }).click();
    await expect(page).toHaveURL(/\/en\/passport$/);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});
