import type { CountryCode, CountryMark, MarkStatus } from '../types';

const beenThere = (status: MarkStatus) => status === 'visited' || status === 'lived';

/**
 * The mark after the user picks a status on the map (ADR 0009).
 * - New mark: created now.
 * - Switching between visited and lived keeps createdAt, so the stamp keeps its date.
 * - Moving from the wishlist to visited/lived (or back) starts a new createdAt: the stamp is
 *   earned now, and "latest country" reflects it.
 * - The first-visit year and note are kept.
 */
export function nextMark(
  existing: CountryMark | undefined,
  countryCode: CountryCode,
  status: MarkStatus,
  now: Date = new Date(),
): CountryMark {
  if (!existing) return { countryCode, status, createdAt: now.toISOString() };
  const keepDate = beenThere(existing.status) === beenThere(status);
  return { ...existing, status, createdAt: keepDate ? existing.createdAt : now.toISOString() };
}
