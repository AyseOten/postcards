import { isMarkable } from '../countries';
import { isMarkStatus, type CountryMark } from '../types';

/** SPEC.md §5.2: optional short note, max 280 characters. */
export const NOTE_MAX_LENGTH = 280;

/** Earliest accepted first-visit year (ADR 0008). The latest is the current year. */
export const FIRST_VISIT_YEAR_MIN = 1900;

export type MarkError =
  | 'not-an-object'
  | 'unknown-country'
  | 'invalid-status'
  | 'invalid-created-at'
  | 'invalid-first-visit-year'
  | 'note-too-long'
  | 'invalid-note';

export type MarkCheck = { ok: true; mark: CountryMark } | { ok: false; errors: MarkError[] };

/** Note length in characters as people count them (an emoji is one). */
export function noteLength(note: string): number {
  return [...note].length;
}

/**
 * Validates anything that claims to be a mark (stored data, form input, later API data)
 * and returns a clean copy with only known fields. Used by every repository (ADR 0008).
 *
 * @param now the current time, to reject future first-visit years
 */
export function checkMark(input: unknown, now: Date = new Date()): MarkCheck {
  if (typeof input !== 'object' || input === null) return { ok: false, errors: ['not-an-object'] };
  const raw = input as Record<string, unknown>;
  const errors: MarkError[] = [];

  const { countryCode, status, createdAt, firstVisitYear, note } = raw;
  if (typeof countryCode !== 'string' || !isMarkable(countryCode)) errors.push('unknown-country');
  if (!isMarkStatus(status)) errors.push('invalid-status');
  if (typeof createdAt !== 'string' || Number.isNaN(Date.parse(createdAt))) {
    errors.push('invalid-created-at');
  }
  if (
    firstVisitYear !== undefined &&
    (typeof firstVisitYear !== 'number' ||
      !Number.isInteger(firstVisitYear) ||
      firstVisitYear < FIRST_VISIT_YEAR_MIN ||
      firstVisitYear > now.getUTCFullYear())
  ) {
    errors.push('invalid-first-visit-year');
  }
  if (note !== undefined && typeof note !== 'string') errors.push('invalid-note');
  else if (typeof note === 'string' && noteLength(note.trim()) > NOTE_MAX_LENGTH) {
    errors.push('note-too-long');
  }

  if (errors.length) return { ok: false, errors };

  const trimmedNote = typeof note === 'string' ? note.trim() : '';
  return {
    ok: true,
    mark: {
      countryCode: countryCode as string,
      status: status as CountryMark['status'],
      createdAt: createdAt as string,
      ...(firstVisitYear !== undefined ? { firstVisitYear: firstVisitYear as number } : {}),
      ...(trimmedNote ? { note: trimmedNote } : {}),
    },
  };
}

/** The clean mark, or undefined if the input is not a valid mark. */
export function parseMark(input: unknown, now?: Date): CountryMark | undefined {
  const result = checkMark(input, now);
  return result.ok ? result.mark : undefined;
}
