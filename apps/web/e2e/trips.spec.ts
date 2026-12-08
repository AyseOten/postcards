import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll } from './helpers';

test.describe('Trips (Phase 3 spec §5.1, §5.2)', () => {
  test('a trip with stops is created, stays after a reload and shows its countdown', async ({
    page,
  }) => {
    await page.goto('/tr/trips');
    await page.locator('[data-loaded]').waitFor();
    await page.getByRole('button', { name: 'Yeni seyahat' }).click();
    await page.getByRole('textbox', { name: 'Seyahatin adı' }).fill('Japonya baharı');
    await page.getByRole('combobox', { name: 'İlk durak (ülke)' }).fill('japon');
    await page.getByRole('option', { name: /Japonya/ }).dispatchEvent('pointerdown');
    const next = new Date();
    next.setDate(next.getDate() + 20);
    await page.getByLabel('Gidiş').fill(next.toISOString().slice(0, 10));
    await page.getByRole('button', { name: 'Oluştur' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Japonya baharı' })).toBeVisible();
    await page.getByRole('button', { name: 'Durak ekle' }).click();
    await page.getByRole('combobox', { name: 'Ülke' }).fill('kore');
    await page.getByRole('option').first().dispatchEvent('pointerdown');
    await page.getByRole('button', { name: 'Kaydet' }).click();
    await expect(page.getByRole('region', { name: 'Rota' }).getByText('Güney Kore')).toBeVisible();

    await page.reload();
    await expect(page.getByRole('region', { name: 'Rota' }).getByText('Güney Kore')).toBeVisible();
    await page.getByRole('link', { name: 'Seyahatler' }).first().click();
    await expect(page.getByRole('region', { name: 'Yaklaşan seyahatler' })).toContainText(/gün kaldı/);
    await expectNoSidewaysScroll(page);
  });
});
