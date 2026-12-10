import { isMarkable } from '../countries';
import { FIRST_VISIT_YEAR_MIN } from '../marks/validate';
import { canRate } from '../ratings';
import type { CountryCode, CountryMark } from '../types';

/**
 * "Anıların" (Phase 2 spec §5.8, ADR 0023): the user's memories of a country, like a diary.
 * The `Postcard` of `ARCHITECTURE.md`, as text on the device; Phase 4 adds photos to the same
 * records.
 */
export interface Postcard {
  id: string;
  countryCode: CountryCode;
  /** A year ("2024") or a month ("2024-04"). */
  date?: string;
  /** Free text with line breaks kept. */
  text: string;
  /** Plain names of the people who were there. */
  companions?: string[];
  /** A short free-text line ("Kyoto, Nara") until cities come (Phase 5). */
  places?: string;
  /**
   * The trip it was written in (2026-12-10: memories are written in trips and deleted with
   * them). Older memories have none and are matched to a trip by their date.
   */
  tripId?: string;
  /** ISO 8601 timestamps. */
  createdAt: string;
  updatedAt: string;
}

export const POSTCARD_TEXT_MAX_LENGTH = 2000;
export const POSTCARD_PLACES_MAX_LENGTH = 120;
export const POSTCARD_COMPANIONS_MAX = 10;
export const POSTCARD_COMPANION_MAX_LENGTH = 30;
export const POSTCARDS_PER_COUNTRY_MAX = 50;

/** What the form sends: companions may be one comma-separated string ("Elif, Can"). */
export interface PostcardInput {
  date?: string;
  text: string;
  companions?: string | readonly string[];
  places?: string;
}

export type PostcardError =
  | 'not-an-object'
  | 'invalid-id'
  | 'unknown-country'
  | 'invalid-date'
  | 'future-date'
  | 'empty-text'
  | 'text-too-long'
  | 'invalid-companions'
  | 'too-many-companions'
  | 'companion-too-long'
  | 'places-too-long'
  | 'invalid-created-at'
  | 'invalid-updated-at'
  | 'invalid-trip-id';

export type PostcardCheck =
  { ok: true; postcard: Postcard } | { ok: false; errors: PostcardError[] };

export type PostcardFieldsCheck =
  | { ok: true; fields: Pick<Postcard, 'date' | 'text' | 'companions' | 'places'> }
  | { ok: false; errors: PostcardError[] };

/** Characters as people count them (an emoji is one), as for notes and list items. */
export const textLength = (text: string) => [...text].length;

/**
 * Diary text: line breaks are kept (at most one empty line in a row), other control characters
 * become spaces, and spaces at the ends of lines and of the text are removed.
 */
export function cleanMemoryText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[^\P{Cc}\n]/gu, ' ')
    .split('\n')
    .map((line) => line.replace(/[^\S\n]+/g, ' ').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** One line of text: control characters and runs of spaces become one space. */
function cleanLine(text: string): string {
  return text
    .replace(/\p{Cc}/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Names typed with commas or on separate lines ("Elif, Can"), cleaned, with blanks and repeats
 * (case-insensitive) left out, in the order typed.
 */
export function parseCompanions(input: string | readonly string[]): string[] {
  const parts = typeof input === 'string' ? input.split(/[,;\n]/) : input;
  const seen = new Set<string>();
  const names: string[] = [];
  for (const part of parts) {
    const name = cleanLine(part);
    const key = name.toLocaleLowerCase('tr');
    if (!name || seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  return names;
}

const DATE_PATTERN = /^(\d{4})(?:-(\d{2}))?$/;

/** A year ("2024") or month ("2024-04") from 1900 on; `now` also rules out the future. */
function checkDate(date: string, now?: Date): PostcardError | undefined {
  const match = DATE_PATTERN.exec(date);
  if (!match) return 'invalid-date';
  const year = Number(match[1]);
  const month = match[2] === undefined ? undefined : Number(match[2]);
  if (year < FIRST_VISIT_YEAR_MIN || (month !== undefined && (month < 1 || month > 12))) {
    return 'invalid-date';
  }
  if (now) {
    const thisYear = now.getUTCFullYear();
    if (year > thisYear) return 'future-date';
    if (year === thisYear && month !== undefined && month > now.getUTCMonth() + 1) {
      return 'future-date';
    }
  }
  return undefined;
}

/**
 * Checks and cleans what the user typed (§5.8). `now` rules out dates in the future. Blank
 * optional fields are left out.
 */
export function checkPostcardFields(input: PostcardInput, now?: Date): PostcardFieldsCheck {
  const errors: PostcardError[] = [];
  const text = cleanMemoryText(typeof input.text === 'string' ? input.text : '');
  if (!text) errors.push('empty-text');
  else if (textLength(text) > POSTCARD_TEXT_MAX_LENGTH) errors.push('text-too-long');

  const date = typeof input.date === 'string' ? input.date.trim() : '';
  const dateError = date ? checkDate(date, now) : undefined;
  if (dateError) errors.push(dateError);

  const companions = input.companions === undefined ? [] : parseCompanions(input.companions);
  if (companions.length > POSTCARD_COMPANIONS_MAX) errors.push('too-many-companions');
  if (companions.some((name) => textLength(name) > POSTCARD_COMPANION_MAX_LENGTH)) {
    errors.push('companion-too-long');
  }

  const places = typeof input.places === 'string' ? cleanLine(input.places) : '';
  if (textLength(places) > POSTCARD_PLACES_MAX_LENGTH) errors.push('places-too-long');

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    fields: {
      ...(date ? { date } : {}),
      text,
      ...(companions.length ? { companions } : {}),
      ...(places ? { places } : {}),
    },
  };
}

const isTimestamp = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value));

/**
 * Validates anything that claims to be a postcard (stored data, later API data) and returns a
 * clean copy with only known fields. Stored dates are not checked against today, so a wrong
 * device clock never hides a memory.
 */
export function checkPostcard(input: unknown): PostcardCheck {
  if (typeof input !== 'object' || input === null) return { ok: false, errors: ['not-an-object'] };
  const raw = input as Record<string, unknown>;
  const errors: PostcardError[] = [];
  if (typeof raw.id !== 'string' || !raw.id.trim()) errors.push('invalid-id');
  if (typeof raw.countryCode !== 'string' || !isMarkable(raw.countryCode)) {
    errors.push('unknown-country');
  }
  if (!isTimestamp(raw.createdAt)) errors.push('invalid-created-at');
  if (!isTimestamp(raw.updatedAt)) errors.push('invalid-updated-at');
  if (raw.date !== undefined && typeof raw.date !== 'string') errors.push('invalid-date');
  if (raw.companions !== undefined && !Array.isArray(raw.companions)) {
    errors.push('invalid-companions');
  }
  const tripId = raw.tripId;
  if (
    tripId !== undefined &&
    (typeof tripId !== 'string' || tripId.trim().length === 0 || tripId.length > 64)
  ) {
    errors.push('invalid-trip-id');
  }
  const fields = checkPostcardFields({
    text: typeof raw.text === 'string' ? raw.text : '',
    ...(typeof raw.date === 'string' ? { date: raw.date } : {}),
    ...(Array.isArray(raw.companions)
      ? { companions: raw.companions.filter((c): c is string => typeof c === 'string') }
      : {}),
    ...(typeof raw.places === 'string' ? { places: raw.places } : {}),
  });
  if (!fields.ok) errors.push(...fields.errors);
  if (errors.length || !fields.ok) return { ok: false, errors };
  return {
    ok: true,
    postcard: {
      id: raw.id as string,
      countryCode: raw.countryCode as string,
      ...fields.fields,
      ...(typeof tripId === 'string' ? { tripId } : {}),
      createdAt: raw.createdAt as string,
      updatedAt: raw.updatedAt as string,
    },
  };
}

/** A new memory for a country from the form's fields, written in a trip when `tripId` is given. */
export function newPostcard(
  id: string,
  countryCode: CountryCode,
  input: PostcardInput,
  now: Date,
  tripId?: string,
): PostcardCheck {
  const fields = checkPostcardFields(input, now);
  if (!fields.ok) return fields;
  const at = now.toISOString();
  return checkPostcard({
    id,
    countryCode,
    ...fields.fields,
    ...(tripId ? { tripId } : {}),
    createdAt: at,
    updatedAt: at,
  });
}

/** The memory with the form's fields; id, country and createdAt stay. */
export function editPostcard(postcard: Postcard, input: PostcardInput, now: Date): PostcardCheck {
  const fields = checkPostcardFields(input, now);
  if (!fields.ok) return fields;
  const { id, countryCode, createdAt, tripId } = postcard;
  return checkPostcard({
    id,
    countryCode,
    ...fields.fields,
    ...(tripId ? { tripId } : {}),
    createdAt,
    updatedAt: now.toISOString(),
  });
}

/**
 * Newest first by date (a month counts as later than its bare year), then memories without a
 * date, newest written first (§5.8).
 */
export function sortPostcards(postcards: readonly Postcard[]): Postcard[] {
  const key = (date: string) => (date.length === 4 ? `${date}-00` : date);
  return [...postcards].sort((a, b) => {
    if (a.date && b.date && a.date !== b.date) return key(b.date).localeCompare(key(a.date));
    if (a.date && !b.date) return -1;
    if (!a.date && b.date) return 1;
    return b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id);
  });
}

/** A country's memories, sorted (§5.8). */
export function postcardsForCountry(
  postcards: readonly Postcard[],
  countryCode: CountryCode,
): Postcard[] {
  return sortPostcards(postcards.filter((p) => p.countryCode === countryCode));
}

/** Memories are shown only for a country that is visited or lived right now, like ratings. */
export function canKeepMemories(mark: Pick<CountryMark, 'status'> | undefined): boolean {
  return canRate(mark);
}

/** The fixed id of the memory made from a country's old note, so the move never runs twice. */
export function noteMemoryId(countryCode: CountryCode): string {
  return `note-${countryCode}`;
}

/**
 * The memory that replaces a mark's old note (ADR 0023): its text, dated with the first-visit
 * year, written when the country was marked. Undefined when the mark has no note.
 */
export function postcardFromNote(mark: CountryMark): Postcard | undefined {
  if (!mark.note?.trim()) return undefined;
  const result = checkPostcard({
    id: noteMemoryId(mark.countryCode),
    countryCode: mark.countryCode,
    ...(mark.firstVisitYear !== undefined ? { date: String(mark.firstVisitYear) } : {}),
    text: mark.note,
    createdAt: mark.createdAt,
    updatedAt: mark.createdAt,
  });
  return result.ok ? result.postcard : undefined;
}
