import { expect, type Page } from '@playwright/test';

/** Stored marks, the way the app keeps them (packages/data). */
export const MARKS_KEY = 'postcards.marks.v1';

export interface StoredMark {
  countryCode: string;
  status: 'visited' | 'lived' | 'wishlist';
  createdAt: string;
  firstVisitYear?: number;
  /** The old country note, moved into memories on load (ADR 0023). */
  note?: string;
}

/**
 * Waits until the flat map is interactive: the viewport sets data-pannable after hydration, once
 * it has measured the box and drawn the start view. Tapping earlier would hit a page that is not
 * listening yet (slow CI machines).
 */
export async function mapReady(page: Page) {
  await page.locator('[data-mode="flat"][data-pannable]').waitFor();
}

/** Opens a page with these marks already stored, as a returning visitor would have them. */
export async function openWithMarks(page: Page, path: string, marks: StoredMark[]) {
  await page.goto(path);
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [
    MARKS_KEY,
    JSON.stringify(marks),
  ] as const);
  await page.reload();
}

export function visited(codes: string[]): StoredMark[] {
  return codes.map((countryCode, i) => ({
    countryCode,
    status: 'visited',
    createdAt: new Date(Date.UTC(2024, 0, 1 + i)).toISOString(),
  }));
}

/** What is stored now, as "TR:visited" strings. */
export async function storedMarks(page: Page): Promise<string[]> {
  const raw = await page.evaluate((key) => localStorage.getItem(key), MARKS_KEY);
  const marks = (raw ? JSON.parse(raw) : []) as StoredMark[];
  return marks.map((m) => `${m.countryCode}:${m.status}`).sort();
}

/** A country on the flat map. */
export function country(page: Page, code: string) {
  // Not the raised copy drawn on top of a chosen country (2026-12-09).
  return page.locator(`svg[data-map="flat"] [data-code="${code}"]:not([data-raised])`);
}

/**
 * Taps (phone) or clicks (desktop) the middle of a country, as a person would. `touch` comes
 * from the test's `hasTouch` fixture.
 */
export async function tapCountry(page: Page, code: string, touch: boolean) {
  await mapReady(page);
  // TEMPORARY diagnosis for #169 (CI only sees two shapes): print where each one lives.
  const where = await page.evaluate((c) => {
    const nodes = [...document.querySelectorAll(`svg[data-map="flat"] [data-code="${c}"]:not([data-raised])`)];
    return nodes.map((n) => {
      const chain: string[] = [];
      for (let e: Element | null = n; e && chain.length < 8; e = e.parentElement) {
        chain.push(`${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${String(e.getAttribute('class') ?? '').slice(0, 20)}[${[...e.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name + '=' + a.value.slice(0, 10)).join(',')}]`);
      }
      return chain.join(' < ');
    });
  }, code);
  if (where.length > 1) console.log(`DIAG ${code} x${where.length}:\n${where.join('\n')}\nsvgs=${await page.locator('svg[data-map="flat"]').count()}`);
  await expect(country(page, code)).toBeVisible();
  const box = await country(page, code).boundingBox();
  if (!box) throw new Error(`${code} is not on screen`);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

/** The status menu, named after the place. */
export function menu(page: Page, place: string) {
  return page.getByRole('dialog', { name: place });
}

/** The page never scrolls sideways (SPEC.md §5.16: every width). */
export async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}
