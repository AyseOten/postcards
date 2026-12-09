import { expect, test } from '@playwright/test';

/**
 * No focus frame after a click or a tap, but one for keyboard users (2026-12-09, WCAG 2.4.7).
 * Desktop projects only: phones have no keyboard to Tab with.
 */
test.describe('Focus frames', () => {
  test('a click leaves no frame; Tab shows one', async ({ page, isMobile, browserName }) => {
    test.skip(isMobile, 'needs a keyboard');
    await page.goto('/tr/explore');
    const chip = page.getByRole('button', { name: /^Asya/ });
    await chip.click();
    expect(await chip.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
    // Safari on a Mac moves to buttons with Option+Tab; plain Tab skips them.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    const ring = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return el ? getComputedStyle(el).outlineStyle : 'none';
    });
    expect(ring).not.toBe('none');
  });
});
