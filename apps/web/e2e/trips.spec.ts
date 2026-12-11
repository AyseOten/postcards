import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll } from './helpers';

test.describe('Trips (Phase 3 spec §5.1, §5.2)', () => {
  test('a trip with stops is created, stays after a reload and shows its countdown', async ({
    page,
  }) => {
    await page.goto('/tr/trips');
    await page.locator('[data-loaded]').waitFor();
    await page.getByRole('button', { name: 'Yeni seyahat' }).first().click();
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
    await expect(page.getByRole('region', { name: 'Yaklaşan seyahatler' })).toContainText(
      /gün kaldı/,
    );
    await expectNoSidewaysScroll(page);
  });
});

test.describe('Belgeler (Phase 3.5 spec §5.4)', () => {
  test('a PDF added to an upcoming trip stays on this device after a reload', async ({ page }) => {
    const start = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
    const at = new Date().toISOString();
    await page.goto('/tr/trips');
    await page.evaluate(
      ([s, a]) =>
        localStorage.setItem(
          'postcards.trips.v1',
          JSON.stringify([
            {
              id: 'doc-trip',
              title: 'Tokyo',
              start: s,
              stops: [],
              flights: [],
              expenses: [],
              createdAt: a,
              updatedAt: a,
            },
          ]),
        ),
      [start, at] as const,
    );
    await page.goto('/tr/trips/doc-trip');
    const card = page.getByRole('region', { name: 'Belgeler' });
    await expect(card.getByText(/yalnızca bu cihazda saklanır/)).toBeVisible();
    await card.locator('input[type="file"]').setInputFiles({
      name: 'e-Bilet.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 test'),
    });
    await expect(card.getByRole('button', { name: 'e-Bilet.pdf belgesini aç' })).toBeVisible();
    await page.reload();
    await expect(
      page
        .getByRole('region', { name: 'Belgeler' })
        .getByRole('button', { name: 'e-Bilet.pdf belgesini aç' }),
    ).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
});
