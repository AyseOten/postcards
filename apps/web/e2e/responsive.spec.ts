import { expect, test, type Page } from '@playwright/test';
import { PAGES, seed } from './pages';

/**
 * Every screen at every common width (2026-12-09, product owner: high priority): small phone,
 * phone, tablet, laptop, wide desktop. Nothing may scroll sideways, and no visible element may
 * reach past the right edge (CLAUDE.md: no fixed device sizes).
 */
const WIDTHS = [320, 375, 768, 1024, 1440];

/** Visible elements whose right edge is past the viewport (ignoring hidden and clipped ones). */
async function overflowing(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const out: string[] = [];
    for (const el of Array.from(document.body.querySelectorAll<HTMLElement>('*'))) {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      if (rect.right <= width + 1) continue;
      // Inside something that clips or scrolls on purpose (map canvas, scrolling chips).
      let clipped = false;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const style = getComputedStyle(p);
        if (/(hidden|auto|scroll|clip)/.test(style.overflowX)) {
          clipped = true;
          break;
        }
      }
      if (clipped || getComputedStyle(el).position === 'fixed') continue;
      out.push(
        `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} → ${Math.round(rect.right)}px`,
      );
    }
    return out.slice(0, 5);
  });
}

test.describe('Responsive: every page at every width', () => {
  test.skip(
    ({ browserName, isMobile }) => isMobile || browserName !== 'chromium',
    'one engine sizes the window',
  );

  for (const width of WIDTHS) {
    test(`${width}px wide`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width, height: 900 });
      await seed(page);
      for (const path of PAGES) {
        await page.goto(path);
        await page
          .locator('[data-loaded]')
          .first()
          .waitFor({ timeout: 3000 })
          .catch(() => {});
        await page.waitForTimeout(300);
        // Report the page, how far it scrolls sideways and what sticks out, in one message.
        const sideways = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect({ path, sideways, past: await overflowing(page) }).toEqual({
          path,
          sideways: expect.any(Number),
          past: [],
        });
        expect(sideways, `${path} at ${width}px scrolls sideways`).toBeLessThanOrEqual(0);
      }
    });
  }
});
