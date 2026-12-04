import type { CountryCode, CountryMark } from '../types';
import { beenThereCountries, byCreatedAt } from './marks';

export interface Stamp {
  countryCode: CountryCode;
  /** When the country was marked (ISO 8601), not the first-visit year (ADR 0007). */
  earnedAt: string;
}

/**
 * One stamp per country visited or lived in, oldest first (SPEC.md §5.5).
 * Computed from marks, never stored. Antarctica earns no stamp (ADR 0007).
 */
export function getStamps(marks: readonly CountryMark[]): Stamp[] {
  return beenThereCountries(marks)
    .sort(byCreatedAt)
    .map((mark) => ({ countryCode: mark.countryCode, earnedAt: mark.createdAt }));
}
