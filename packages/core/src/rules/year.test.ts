import type { CountryMark } from '../types';
import { getYearSummary, visitYear } from './year';

const mark = (
  countryCode: string,
  status: CountryMark['status'],
  firstVisitYear?: number,
  createdAt = '2026-03-01T10:00:00.000Z',
): CountryMark => ({
  countryCode,
  status,
  createdAt,
  ...(firstVisitYear ? { firstVisitYear } : {}),
});

describe('getYearSummary', () => {
  const marks = [
    mark('FR', 'visited', 2026, '2024-03-01T10:00:00.000Z'),
    mark('JP', 'lived', 2026, '2026-01-15T10:00:00.000Z'),
    mark('IT', 'visited', 2019, '2026-02-01T10:00:00.000Z'),
    mark('DE', 'visited', undefined, '2026-04-01T10:00:00.000Z'),
    mark('ES', 'visited', undefined, '2025-04-01T10:00:00.000Z'),
    mark('IS', 'wishlist'),
    mark('AQ', 'visited', 2026),
  ];

  it('uses the first-visit year when there is one, not the date it was added', () => {
    const summary = getYearSummary(marks, 2026);
    expect(summary.firstVisits).toEqual(expect.arrayContaining(['FR', 'JP']));
    expect(summary.firstVisits).not.toContain('IT');
    expect(getYearSummary(marks, 2019).firstVisits).toEqual(['IT']);
  });

  it('counts a country without a year by the year it was marked, and says how many', () => {
    const summary = getYearSummary(marks, 2026);
    expect(summary.firstVisits).toContain('DE');
    expect(summary.firstVisits).not.toContain('ES');
    expect(summary.byMarkedYear).toBe(1);
    expect(getYearSummary(marks, 2025).firstVisits).toEqual(['ES']);
  });

  it('keeps the order in which countries were marked', () => {
    expect(getYearSummary(marks, 2026).firstVisits).toEqual(['FR', 'JP', 'DE']);
  });

  it('leaves out the wishlist and special regions such as Antarctica', () => {
    const summary = getYearSummary(marks, 2026);
    expect(summary.firstVisits).not.toContain('IS');
    expect(summary.firstVisits).not.toContain('AQ');
  });

  it('gives the same year as the passport stamp', () => {
    expect(visitYear(mark('DE', 'visited', undefined, '2023-05-01T00:00:00.000Z'))).toBe(2023);
    expect(visitYear(mark('DE', 'visited', 2010, '2023-05-01T00:00:00.000Z'))).toBe(2010);
  });
});
