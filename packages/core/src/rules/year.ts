import type { CountryCode, CountryMark } from '../types';
import { beenThereCountries, byCreatedAt } from './marks';

export interface YearSummary {
  year: number;
  /** Countries visited or lived in whose first-visit year is `year`, in the order marked. */
  firstVisits: readonly CountryCode[];
  /** Countries visited or lived in with no first-visit year yet (left out of the count). */
  missingYear: number;
}

/**
 * The "Bu yıl" card (SPEC.md §5.1): countries first visited in a given year, by the first-visit
 * year the user entered, not the date the country was added to the map. Countries without a
 * year are left out and counted separately, so the card can ask for them. A return trip to a
 * country first visited earlier does not count; trips (Phase 2) will cover that.
 */
export function getYearSummary(marks: readonly CountryMark[], year: number): YearSummary {
  const been = beenThereCountries(marks);
  const firstVisits = been
    .filter((mark) => mark.firstVisitYear === year)
    .sort(byCreatedAt)
    .map((mark) => mark.countryCode);
  const missingYear = been.filter((mark) => mark.firstVisitYear === undefined).length;
  return { year, firstVisits, missingYear };
}
