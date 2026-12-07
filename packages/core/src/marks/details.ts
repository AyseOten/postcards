import type { CountryMark } from '../types';
import { checkMark, type MarkCheck } from './validate';

export interface MarkDetails {
  /** A whole year, or undefined to clear it. */
  firstVisitYear?: number;
  /**
   * Free text; blank clears it, undefined keeps the current one. Trimmed and limited to 280
   * characters by checkMark. The detail no longer writes notes (they became memories, ADR 0023);
   * keeping it means a note not moved yet (storage full) is not lost when the year changes.
   */
  note?: string;
}

/**
 * The mark with a new first-visit year and note (SPEC.md §5.2, country detail). Status and
 * createdAt stay the same. Returns errors (e.g. a future year, a note over 280 characters)
 * instead of a mark when the details are not valid.
 */
export function withDetails(
  mark: CountryMark,
  details: MarkDetails,
  now: Date = new Date(),
): MarkCheck {
  const { countryCode, status, createdAt } = mark;
  return checkMark(
    {
      countryCode,
      status,
      createdAt,
      ...(details.firstVisitYear !== undefined ? { firstVisitYear: details.firstVisitYear } : {}),
      ...(details.note !== undefined
        ? { note: details.note }
        : mark.note !== undefined
          ? { note: mark.note }
          : {}),
    },
    now,
  );
}
