import { getMarkable, isCountry } from '../countries';
import { isMarkStatus, type CountryMark } from '../types';

/**
 * Cleans marks before any rule uses them:
 * - drops marks with an unknown code or status;
 * - keeps one mark per code, the most recently created one.
 * Repositories already keep one mark per code; this makes the rules safe on any input.
 */
export function normalizeMarks(marks: readonly CountryMark[]): CountryMark[] {
  const latest = new Map<string, CountryMark>();
  for (const mark of marks) {
    if (!getMarkable(mark.countryCode) || !isMarkStatus(mark.status)) continue;
    const existing = latest.get(mark.countryCode);
    if (!existing || mark.createdAt > existing.createdAt) latest.set(mark.countryCode, mark);
  }
  return [...latest.values()];
}

/** "Been there": visited and lived count the same everywhere (ADR 0007). */
export function isBeenThere(mark: CountryMark): boolean {
  return mark.status === 'visited' || mark.status === 'lived';
}

/** Visited or lived marks for countries only (no special regions such as Antarctica). */
export function beenThereCountries(marks: readonly CountryMark[]): CountryMark[] {
  return normalizeMarks(marks).filter((m) => isBeenThere(m) && isCountry(m.countryCode));
}

/** Compares ISO 8601 timestamps; ties are broken by code so results are stable. */
export function byCreatedAt(a: CountryMark, b: CountryMark): number {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
  return a.countryCode.localeCompare(b.countryCode);
}
