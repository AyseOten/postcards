import type { CountryCode, CountryMark } from '../types';
import { beenThereCountries, byCreatedAt } from './marks';

export interface YearSummary {
  year: number;
  /** Countries visited or lived in that belong to `year`, in the order marked. */
  firstVisits: readonly CountryCode[];
  /** How many of them have no first-visit year and were counted by the year they were marked. */
  byMarkedYear: number;
}

/** The calendar year of an ISO 8601 timestamp (UTC), e.g. "2026-03-01T…" → 2026. */
function yearOf(timestamp: string): number {
  return Number(timestamp.slice(0, 4));
}

/**
 * The year a country belongs to: its first-visit year, or the year it was marked when no
 * first-visit year was entered. The passport stamp shows the same year (SPEC.md §5.2).
 */
export function visitYear(mark: CountryMark): number {
  return mark.firstVisitYear ?? yearOf(mark.createdAt);
}

/**
 * The "Bu yıl" card (SPEC.md §5.1): countries visited or lived in whose year (see visitYear) is
 * `year`. The wishlist and special regions such as Antarctica are left out. A return trip to a
 * country first visited earlier does not count; trips (Phase 2) will cover that.
 */
export function getYearSummary(marks: readonly CountryMark[], year: number): YearSummary {
  const inYear = beenThereCountries(marks)
    .filter((mark) => visitYear(mark) === year)
    .sort(byCreatedAt);
  return {
    year,
    firstVisits: inYear.map((mark) => mark.countryCode),
    byMarkedYear: inYear.filter((mark) => mark.firstVisitYear === undefined).length,
  };
}
