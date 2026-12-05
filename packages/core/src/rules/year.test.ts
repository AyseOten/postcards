import type { CountryMark } from '../types';
import { getYearSummary } from './year';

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
    mark('FR', 'visited', 2026, '2026-03-01T10:00:00.000Z'),
    mark('JP', 'lived', 2026, '2026-01-15T10:00:00.000Z'),
    mark('IT', 'visited', 2019, '2026-02-01T10:00:00.000Z'),
    mark('DE', 'visited'),
    mark('IS', 'wishlist'),
    mark('AQ', 'visited', 2026),
  ];

  it('counts countries by first-visit year, not by the date they were added', () => {
    expect(getYearSummary(marks, 2026).firstVisits).toEqual(['JP', 'FR']);
    expect(getYearSummary(marks, 2019).firstVisits).toEqual(['IT']);
  });

  it('leaves out countries without a year and counts them separately', () => {
    const summary = getYearSummary(marks, 2026);
    expect(summary.firstVisits).not.toContain('DE');
    expect(summary.missingYear).toBe(1);
  });

  it('leaves out the wishlist and special regions such as Antarctica', () => {
    const summary = getYearSummary(marks, 2026);
    expect(summary.firstVisits).not.toContain('IS');
    expect(summary.firstVisits).not.toContain('AQ');
  });

  it('is empty for a year with no first visits', () => {
    expect(getYearSummary(marks, 2024)).toEqual({ year: 2024, firstVisits: [], missingYear: 1 });
  });
});
