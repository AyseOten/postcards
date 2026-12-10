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

test.describe('Lists on the country page (Phase 2 spec §5.3)', () => {
  test('add items by typing and from a pasted caption; they stay after a reload', async ({
    page,
  }) => {
    await page.goto('/tr/explore/jp');
    const input = page.getByRole('textbox', { name: /Alınacaklar listesine ekle/ });
    await input.fill('Shiseido güneş kremi');
    await input.press('Enter');
    await expect(page.getByRole('checkbox', { name: 'Aldım: Shiseido güneş kremi' })).toBeVisible();

    await page.getByRole('button', { name: 'Metinden ekle' }).click();
    await page
      .getByRole('textbox', { name: 'Metinden ekle' })
      .fill('1. Onitsuka Tiger 👟\n2) Matcha KitKat\n#japonya');
    await page.getByRole('button', { name: '2 maddeyi ekle' }).click();
    await expect(page.getByText('2 madde eklendi')).toBeVisible();

    await page.reload();
    await expect(page.getByRole('checkbox')).toHaveCount(3);
    await expect(page.getByRole('checkbox', { name: 'Aldım: Matcha KitKat' })).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
});

test.describe('Routes (Phase 2 spec §5.3a)', () => {
  test('a route with stops and days stays after a reload', async ({ page }) => {
    await page.goto('/tr/explore/es');
    await page.getByRole('button', { name: 'Rota fikirleri' }).click();
    await page.getByRole('textbox', { name: 'Yeni rota' }).fill('Endülüs');
    await page.getByRole('button', { name: /Oluştur/ }).click();
    const stop = page.getByRole('textbox', { name: 'Endülüs rotasına durak ekle' });
    const stops: [string, string][] = [
      ['Madrid', '2'],
      ['Granada', '2'],
      ['Sevilla', '3'],
    ];
    for (const [name, days] of stops) {
      await stop.fill(name);
      await page.getByRole('combobox', { name: 'Gün' }).selectOption(days);
      await stop.press('Enter');
      await expect(page.getByRole('article', { name: 'Endülüs' })).toContainText(name);
    }
    await page.reload();
    await page.getByRole('button', { name: /Rota fikirleri/ }).click();
    await expect(page.getByRole('article', { name: 'Endülüs' })).toContainText('3 durak · 7 gün');
    await expectNoSidewaysScroll(page);
  });
});

test.describe('Narrow phones', () => {
  test('a country page with lists, routes and picks never scrolls sideways at 340 px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 340, height: 800 });
    for (const code of ['jp', 'es']) {
      await page.goto(`/tr/explore/${code}`);
      await page.getByRole('button', { name: /Rota fikirleri/ }).click();
      await expectNoSidewaysScroll(page);
    }
  });
});

test.describe('Memories (Phase 2 spec §5.8, ADR 0023)', () => {
  test('an old country note becomes the first memory, and a new one stays after a reload', async ({
    page,
  }) => {
    await openWithMarks(page, '/tr/explore/jp', [
      {
        countryCode: 'JP',
        status: 'visited',
        firstVisitYear: 2019,
        note: 'Kyoto’da tapınaklar',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    const memories = page.getByRole('region', { name: 'Anıların' });
    await expect(memories.getByText('Kyoto’da tapınaklar')).toBeVisible();
    const marks = await page.evaluate(() => localStorage.getItem('postcards.marks.v1'));
    expect(JSON.parse(marks ?? '[]')[0]).not.toHaveProperty('note');

    // Memories are written in trips (2026-12-10). Japan was marked before automatic trips, so
    // "Anı ekle" adds its undated trip and opens the trip's memory form.
    await memories.getByRole('button', { name: 'Anı ekle' }).click();
    await expect(page).toHaveURL(/\/tr\/trips\/[^/?]+\?memory=new/);
    const form = page.getByRole('form', { name: 'Yeni anı' });
    await form.getByRole('textbox', { name: /Yazı/ }).fill('Nara’da geyikler.\nÇok güzeldi.');
    await form.getByRole('textbox', { name: /Kimlerle/ }).fill('Elif, Can');
    await form.getByRole('button', { name: 'Kaydet' }).click();
    await expect(form).toBeHidden();

    await page.goto('/tr/explore/jp');
    await expect(memories.getByRole('link', { name: 'Seyahat: Japonya' }).first()).toBeVisible();
    await expect(memories.getByRole('listitem')).toHaveCount(2);
    await expect(memories.getByText(/Nara’da geyikler/)).toBeVisible();
    await expectNoSidewaysScroll(page);

    // "Anıların ›" in the map's country detail jumps to the card.
    await page.goto('/tr/explore/jp#memories');
    await expect(memories).toBeInViewport();
  });
});

test.describe('Back from a country page (bug, 2026-12-07)', () => {
  test('a flag in "Bu yıl" opens the country, and "Geri" returns to the map', async ({ page }) => {
    // Marked today, so Japan is in "Bu yıl".
    await openWithMarks(page, '/tr', [
      { countryCode: 'JP', status: 'visited', createdAt: new Date().toISOString() },
    ]);
    await page.getByRole('link', { name: 'Japonya', exact: true }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: 'Japonya' })).toBeVisible();
    await page.getByRole('link', { name: 'Geri' }).click();
    await expect(page).toHaveURL(/\/tr$/);
  });

  test('a country page opened on its own goes back to Explore', async ({ page }) => {
    await page.goto('/tr/explore/jp');
    await page.locator('[data-loaded]').waitFor();
    await page.getByRole('link', { name: 'Geri' }).click();
    await expect(page).toHaveURL(/\/tr\/explore$/);
  });
});
