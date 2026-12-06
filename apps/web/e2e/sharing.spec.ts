import { expect, test } from '@playwright/test';
import { menu, openWithMarks, tapCountry, visited } from './helpers';

test.describe('Celebrations and the share card (SPEC.md §5.6, §5.10)', () => {
  test('the fifth country is celebrated once, and "Paylaş" makes a card with that moment', async ({
    page,
    hasTouch,
  }) => {
    await openWithMarks(page, '/tr', visited(['FR', 'DE', 'IT', 'ES']));
    await tapCountry(page, 'TR', hasTouch);
    await menu(page, 'Türkiye').getByRole('button', { name: 'Gittim' }).click();

    const celebration = page.getByRole('dialog', { name: 'İlk 5 Ülke' });
    await expect(celebration).toBeVisible();
    await celebration.getByRole('button', { name: 'Paylaş' }).click();
    await expect(celebration).toBeHidden();

    const share = page.getByRole('dialog', { name: 'Paylaşım kartı' });
    const card = share.getByRole('img');
    await expect(card).toBeVisible({ timeout: 15_000 });
    // A real 1080×1350 PNG drawn on the device.
    expect(await card.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1080);
    await expect(share.getByRole('link', { name: 'İndir' })).toHaveAttribute(
      'download',
      'postcards-post.png',
    );

    // Loading the page again never celebrates.
    await page.reload();
    await expect(page.getByRole('dialog', { name: 'İlk 5 Ülke' })).toBeHidden();
  });

  test('the card can be shared any time from the map, as a post or a story', async ({ page }) => {
    await openWithMarks(page, '/tr', visited(['TR', 'JP']));
    await page.getByRole('button', { name: 'Kartını paylaş' }).click();
    const share = page.getByRole('dialog', { name: 'Paylaşım kartı' });
    await share.getByRole('button', { name: 'Hikâye' }).click();
    const card = share.getByRole('img');
    await expect(card).toBeVisible({ timeout: 15_000 });
    await expect.poll(() => card.evaluate((img: HTMLImageElement) => img.naturalHeight)).toBe(1920);
    await page.keyboard.press('Escape');
    await expect(share).toBeHidden();
  });
});
