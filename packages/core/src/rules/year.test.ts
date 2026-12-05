import { getYearSummary } from './year';
import type { CountryMark } from '../types';

const mark = (
  countryCode: string,
  status: CountryMark['status'],
  createdAt: string,
): CountryMark => ({
  countryCode,
  status,
  createdAt,
});

describe('getYearSummary', () => {
  const marks = [
    mark('FR', 'visited', '2026-03-01T10:00:00.000Z'),
    mark('JP', 'lived', '2026-01-15T10:00:00.000Z'),
    mark('IT', 'visited', '2025-12-31T23:00:00.000Z'),
    mark('IS', 'wishlist', '2026-02-01T10:00:00.000Z'),
    mark('AQ', 'visited', '2026-04-01T10:00:00.000Z'),
  ];

  it('lists the countries visited or lived in that were added in the year, oldest first', () => {
    expect(getYearSummary(marks, 2026).added).toEqual(['JP', 'FR']);
  });

  it('counts wishlist marks separately and leaves out special regions such as Antarctica', () => {
    const summary = getYearSummary(marks, 2026);
    expect(summary.wishlistAdded).toBe(1);
    expect(summary.added).not.toContain('AQ');
  });

  it('is empty for a year with no marks', () => {
    expect(getYearSummary(marks, 2024)).toEqual({ year: 2024, added: [], wishlistAdded: 0 });
  });
});
