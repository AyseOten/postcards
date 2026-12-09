import type { Page } from '@playwright/test';
import { visited } from './helpers';

const at = '2026-01-01T00:00:00.000Z';

/** Every page the app has, for the checks that walk them all (responsive, hit test). */
export const PAGES = [
  '/tr',
  '/tr/trips',
  '/tr/trips/jp',
  '/tr/explore',
  '/tr/explore/jp',
  '/tr/friends',
  '/tr/passport',
  '/tr/settings',
  '/tr/privacy',
  '/tr/terms',
  '/tr/passport/de',
];

/** Marks, a trip and the rest, so every page has something on it. */
export async function seed(page: Page) {
  await page.goto('/tr');
  await page.evaluate(
    ([marks, at]) => {
      localStorage.setItem('postcards.marks.v1', JSON.stringify(marks));
      localStorage.setItem(
        'postcards.trips.v1',
        JSON.stringify([
          {
            id: 'jp',
            title: 'Japonya baharı ve uzun bir başlık',
            start: '2027-04-04',
            end: '2027-04-15',
            stops: [
              { id: 'a', countryCode: 'JP', place: 'Tokyo' },
              { id: 'b', countryCode: 'JP', place: 'Kyoto' },
            ],
            flights: [
              { id: 'f', from: 'IST', to: 'HND', date: '2027-04-04', flightNumber: 'TK52' },
            ],
            expenses: [{ id: 'e', amount: 1200, currency: 'JPY', category: 'food', note: 'Ramen' }],
            createdAt: at,
            updatedAt: at,
          },
        ]),
      );
    },
    [visited(['TR', 'DE', 'IT', 'FR', 'ES', 'GR', 'US', 'BR', 'AU', 'ZA', 'SA']), at] as const,
  );
}
