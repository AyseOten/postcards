import type { CountryCode, CountryMark } from '../types';
import { beenThereCountries, byCreatedAt, normalizeMarks } from './marks';

export interface YearSummary {
  year: number;
  /** Countries marked visited or lived during the year, oldest first. */
  added: readonly CountryCode[];
  /** Wishlist marks added during the year. */
  wishlistAdded: number;
}

/** The calendar year of an ISO 8601 timestamp (UTC), e.g. "2026-03-01T…" → 2026. */
function yearOf(timestamp: string): number {
  return Number(timestamp.slice(0, 4));
}

/**
 * What was added to the map in a given year ("Bu yıl" card). Uses the date a mark was added,
 * not the trip date: trips and their dates come later (ARCHITECTURE.md §2).
 */
export function getYearSummary(marks: readonly CountryMark[], year: number): YearSummary {
  const added = beenThereCountries(marks)
    .filter((mark) => yearOf(mark.createdAt) === year)
    .sort(byCreatedAt)
    .map((mark) => mark.countryCode);
  const wishlistAdded = normalizeMarks(marks).filter(
    (mark) => mark.status === 'wishlist' && yearOf(mark.createdAt) === year,
  ).length;
  return { year, added, wishlistAdded };
}
