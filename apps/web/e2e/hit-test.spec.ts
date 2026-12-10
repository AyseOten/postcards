import { expect, test } from '@playwright/test';
import { PAGES, seed } from './pages';

/**
 * Every control a person can tap gets the tap (2026-12-09: an invisible layer covered the home
 * currency select, and the tests, which set values directly, never noticed). On each page, at
 * phone and desktop size, the middle of each visible button, link, select and text field must
 * be the control itself or something inside it, not a layer on top.
 */
test.describe('Hit test: nothing covers a control', () => {
  test.skip(({ browserName, isMobile }) => isMobile || browserName !== 'chromium', 'one engine');

  for (const width of [375, 1280]) {
    test(`${width}px wide`, async ({ page }) => {
      test.setTimeout(120_000);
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
        const covered = await page.evaluate(() => {
          const out: string[] = [];
          const controls = document.querySelectorAll<HTMLElement>(
            'button, a[href], select, input:not([type="hidden"]), textarea, [role="button"]',
          );
          for (const el of controls) {
            const style = getComputedStyle(el);
            if (style.visibility === 'hidden' || style.display === 'none') continue;
            if (el.closest('[aria-hidden="true"], [inert], dialog:not([open])')) continue;
            // Inside a closed <details> (the trip's expense list): not shown until it opens.
            if (el.closest('details:not([open])') && !el.closest('summary')) continue;
            // Visually hidden controls (a file input behind its button) are reached another way.
            const rect = el.getBoundingClientRect();
            if (rect.width < 4 || rect.height < 4) continue;
            el.scrollIntoView({ block: 'center', inline: 'center' });
            const r = el.getBoundingClientRect();
            const x = r.left + r.width / 2;
            const y = r.top + r.height / 2;
            if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
            const hit = document.elementFromPoint(x, y);
            if (!hit) continue;
            // The tap reaches the control when it lands on it, inside it, or on its label. Landing
            // on a parent is not enough: a parent's ::after over the control is the 2026-12-09 bug.
            const label = el.id ? document.querySelector(`label[for="${el.id}"]`) : null;
            if (el.contains(hit) || el.closest('label')?.contains(hit) || label?.contains(hit)) {
              continue;
            }
            // Fixed bars (the bottom tab bar) cover content while scrolling; not a bug.
            if (
              hit.closest('nav, header') &&
              getComputedStyle(hit.closest('nav, header') as Element).position.match(/fixed|sticky/)
            ) {
              continue;
            }
            const name =
              el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 30) ?? el.tagName;
            out.push(
              `${el.tagName.toLowerCase()} "${name}" is covered by ${hit.tagName.toLowerCase()}.${String(hit.className).slice(0, 30)}`,
            );
          }
          return out;
        });
        expect({ path, covered }).toEqual({ path, covered: [] });
      }
    });
  }
});
