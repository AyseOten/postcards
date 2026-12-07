import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll } from './helpers';

test.describe('Sharing a list (Phase 2 spec §5.4)', () => {
  test('a friend opens my list link and adds it to their own list', async ({ page, browser }) => {
    await page.goto('/tr/explore/jp');
    const input = page.getByRole('textbox', { name: /Alınacaklar listesine ekle/ });
    for (const name of ['Shiseido güneş kremi', 'Matcha KitKat']) {
      await input.fill(name);
      await input.press('Enter');
    }
    await page.getByRole('button', { name: 'Paylaş' }).click();
    await page.getByRole('textbox', { name: 'Adın (isteğe bağlı)' }).fill('Ayşe');
    await page.getByRole('button', { name: 'Link oluştur' }).click();
    const link = await page.getByRole('textbox', { name: 'Paylaşım linki' }).inputValue();
    expect(link).toContain('/l?v=1&d=');

    // The friend: a fresh browser with nothing stored.
    const friend = await browser.newContext();
    const friendPage = await friend.newPage();
    await friendPage.goto(link);
    await expect(friendPage).toHaveURL(/\/tr\/l\?v=1&d=/);
    await expect(friendPage.getByText('Ayşe paylaştı')).toBeVisible();
    await expect(
      friendPage.getByRole('heading', { level: 1, name: 'Japonya · Alınacaklar' }),
    ).toBeVisible();
    await expectNoSidewaysScroll(friendPage);
    await friendPage.getByRole('button', { name: /Listeme ekle/ }).click();
    await expect(friendPage.getByText('2 madde listene eklendi')).toBeVisible();
    await friendPage.getByRole('link', { name: 'Listeme git' }).click();
    await expect(friendPage.getByRole('checkbox', { name: 'Aldım: Matcha KitKat' })).toBeVisible();
    await friend.close();
  });

  test('a broken link shows a friendly message', async ({ page }) => {
    await page.goto('/tr/l?v=1&d=broken');
    await expect(page.getByRole('heading', { name: 'Bu link açılamadı' })).toBeVisible();
  });

  test('the link preview is a PNG built from the link', async ({ request }) => {
    // Seven items (one more than the picture shows, so "+1" is drawn), a note and an emoji.
    const items = [
      ['Shiseido güneş kremi', "Don Quijote'de daha ucuz"],
      ['Matcha KitKat 🍵'],
      ...['Uniqlo', 'Tokyo Banana', 'Muji kalem', 'Pocky', 'Yuzu'].map((name) => [name]),
    ];
    const data = Buffer.from(JSON.stringify({ c: 'JP', k: 'buy', n: 'Ayşe', i: items })).toString(
      'base64url',
    );
    const response = await request.get(`/api/og/list?lang=tr&v=1&d=${data}`);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/png');
  });
});

test.describe('List card (Phase 2 spec §5.5)', () => {
  test('a list can be shared as a post or a story picture', async ({ page }) => {
    await page.goto('/tr/explore/jp');
    const input = page.getByRole('textbox', { name: /Alınacaklar listesine ekle/ });
    await input.fill('Matcha KitKat');
    await input.press('Enter');
    await page.getByRole('button', { name: 'Paylaş' }).click();
    await page.getByRole('button', { name: 'Kart olarak paylaş' }).click();
    const dialog = page.getByRole('dialog', { name: 'Paylaşım kartı' });
    const card = dialog.getByRole('img');
    await expect(card).toBeVisible({ timeout: 15_000 });
    expect(await card.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1080);
    await dialog.getByRole('button', { name: 'Hikâye' }).click();
    await expect.poll(() => card.evaluate((img: HTMLImageElement) => img.naturalHeight)).toBe(1920);
  });
});
