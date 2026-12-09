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

/** A place in the stamp album: earned (visited or lived) or locked (wished for). */
export interface AlbumStamp {
  countryCode: CountryCode;
  locked: boolean;
}

/**
 * The album's order, shared by the passport and the stamp detail (2026-12-09): earned stamps
 * newest first, then the locked ones ("İstiyorum") newest first.
 */
export function stampAlbum(marks: readonly CountryMark[]): AlbumStamp[] {
  const earned = [...getStamps(marks)]
    .reverse()
    .map((stamp) => ({ countryCode: stamp.countryCode, locked: false }));
  const locked = marks
    .filter((mark) => mark.status === 'wishlist')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((mark) => ({ countryCode: mark.countryCode, locked: true }));
  return [...earned, ...locked];
}
