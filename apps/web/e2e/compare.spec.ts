import { expect, test } from '@playwright/test';
import { menu, openWithMarks, storedMarks, tapCountry, visited } from './helpers';

test.describe('Compare with a friend (SPEC.md §5.12)', () => {
  test('a link made on the Friends tab opens for a friend, who marks and replies', async ({
    page,
    browser,
    hasTouch,
  }, testInfo) => {
    // Me: two countries, then a link with my nickname.
    await openWithMarks(page, '/tr/friends', visited(['FR', 'JP']));
    await page.getByLabel('Takma adın').fill('Ayşe');
    await page.getByRole('button', { name: 'Link oluştur' }).click();
    const link = await page.getByLabel('Karşılaştırma linkin').inputValue();
    expect(link).toMatch(/\/friends\/compare\?v=1&n=Ay%C5%9Fe&c=FR,JP$/);

    // My friend, on their own device: nothing stored yet.
    const friend = await browser.newContext({ ...testInfo.project.use, locale: 'tr-TR' });
    const other = await friend.newPage();
    await other.goto(link.replace(/^https?:\/\/[^/]+/, ''));
    await expect(other).toHaveURL(/\/tr\/friends\/compare/);
    await expect(
      other.getByRole('heading', { name: 'Ayşe 2 ülke gezdi. Sen kaç tane?' }),
    ).toBeVisible();
    // The link carries a preview image for WhatsApp and Instagram.
    await expect(other.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /\/api\/og\/compare\?lang=tr&v=1/,
    );
    expect(await storedMarks(other)).toEqual([]);

    await tapCountry(other, 'TR', hasTouch);
    await menu(other, 'Türkiye').getByRole('button', { name: 'Gittim' }).click();
    await expect(other.getByRole('heading', { name: 'Ayşe ile haritanız' })).toBeVisible();
    expect(await storedMarks(other)).toEqual(['TR:visited']);

    const reply = other.getByRole('region', { name: 'Cevap ver' });
    await reply.getByRole('button', { name: 'Cevap ver' }).click();
    await expect(reply.getByLabel('Karşılaştırma linkin')).toHaveValue(/c=TR$/);
    await friend.close();
  });

  test('the preview image is a PNG', async ({ request }) => {
    const response = await request.get('/api/og/compare?lang=tr&v=1&n=Can&c=TR,JP');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/png');
  });

  test('a broken link gets a friendly message', async ({ page }) => {
    await page.goto('/tr/friends/compare?c=JP');
    await expect(page.getByRole('heading', { name: 'Bu link açılamadı' })).toBeVisible();
  });
});
