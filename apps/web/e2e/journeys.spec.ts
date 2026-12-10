import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll, mapReady, openWithMarks, visited } from './helpers';

/** Flows that cross pages: what one screen saves, another must show (2026-12-09). */
test.describe('Journeys across pages', () => {
  test('a country marked "Gittim" is suggested on Seyahatler, and becomes a trip with dates', async ({
    page,
  }) => {
    await page.goto('/tr/explore/de');
    await page.getByRole('button', { name: 'Gittim' }).first().click();
    await page.goto('/tr/trips');
    // No trip was made by marking (ADR 0032, revised 2026-12-10): a suggestion chip instead.
    await expect(page.getByRole('region', { name: 'Tarihsiz' })).toHaveCount(0);
    const suggestions = page.getByRole('region', { name: /Haritandaki ülkeler/ });
    await suggestions.getByRole('button', { name: 'Almanya' }).click();
    await page
      .getByRole('dialog', { name: 'Almanya' })
      .getByRole('button', { name: 'Tarih ekle' })
      .click();
    await expect(page).toHaveURL(/\/tr\/trips\/[^/?]+\?edit=dates/);
    await expect(page.getByRole('heading', { level: 1, name: 'Almanya' })).toBeVisible();
    await page.goto('/tr/trips');
    await expect(page.getByRole('region', { name: 'Tarihsiz' })).toContainText('Almanya');
    await expect(page.getByRole('region', { name: /Haritandaki ülkeler/ })).toHaveCount(0);
    await expectNoSidewaysScroll(page);
  });

  test('a route idea becomes a dated trip, and the idea stays on the country page', async ({
    page,
  }) => {
    await page.goto('/tr/explore/es');
    await page.getByRole('button', { name: /Rota fikirleri/ }).click();
    await page.getByRole('textbox', { name: 'Yeni rota' }).fill('Endülüs');
    await page.getByRole('button', { name: /Oluştur/ }).click();
    const stop = page.getByRole('textbox', { name: 'Endülüs rotasına durak ekle' });
    for (const [name, days] of [
      ['Sevilla', '3'],
      ['Granada', '2'],
    ] as const) {
      await stop.fill(name);
      await page.getByRole('combobox', { name: 'Gün' }).selectOption(days);
      await page.getByRole('button', { name: /^\+?\s*Ekle$/ }).click();
      await expect(page.getByRole('article', { name: 'Endülüs' })).toContainText(name);
    }
    await page.getByRole('button', { name: 'Seyahate dönüştür' }).click();
    await page.getByLabel('Başlangıç tarihi (isteğe bağlı)').fill('2027-04-28');
    await page.getByRole('button', { name: 'Seyahat oluştur' }).click();

    await expect(page).toHaveURL(/\/tr\/trips\//);
    const route = page.getByRole('region', { name: 'Rota' });
    await expect(route).toContainText('Sevilla');
    await expect(route).toContainText('Granada');
    await expect(page.getByRole('heading', { level: 1, name: 'Endülüs' })).toBeVisible();

    await page.goto('/tr/explore/es');
    await page.getByRole('button', { name: /Rota fikirleri/ }).click();
    await expect(page.getByRole('article', { name: 'Endülüs' })).toBeVisible();
  });

  test('a suggested item joins my list with one tap and stays after a reload', async ({ page }) => {
    await page.goto('/tr/explore/jp');
    await page.getByRole('button', { name: 'Japon güneş kremleri listene ekle' }).click();
    await page.reload();
    const lists = page.getByRole('region', { name: 'Listelerin' });
    await expect(lists).toContainText('Japon güneş kremleri');
    await expect(
      page.getByRole('button', { name: 'Japon güneş kremleri listene ekle' }),
    ).toHaveCount(0);
  });
});

test.describe('Map focus (2026-12-09)', () => {
  test('a continent and then a country chosen in the list are shown on the map, raised', async ({
    page,
  }) => {
    await openWithMarks(page, '/tr', visited(['FR', 'DE']));
    await mapReady(page);
    await page
      .getByRole('button', { name: /^Avrupa/ })
      .first()
      .click();
    await page.getByRole('button', { name: 'Fransa', exact: true }).first().click();
    await expect(page.locator('svg[data-map="flat"] [data-raised][data-code="FR"]')).toHaveCount(1);
    await expect(page.getByText('Fransa · Gittim')).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
});
