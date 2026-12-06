import { getMarkable, isCountry } from '../countries';
import { isBeenThere, normalizeMarks } from '../rules/marks';
import type { CountryCode, CountryMark } from '../types';

/** Format version written into every compare link (SPEC.md §5.12). */
export const COMPARE_LINK_VERSION = 1;

/** Longest nickname, in characters (code points). */
export const NICKNAME_MAX_LENGTH = 20;

/**
 * What a compare link carries, and nothing more (SPEC.md §5.12, ARCHITECTURE.md §13): a
 * nickname, the visited-or-lived places and the wishlist. Never notes, years, dates or trips.
 */
export interface CompareProfile {
  nickname: string;
  /** Visited or lived markable places, ordered by code. */
  been: readonly CountryCode[];
  /** Wishlist places, ordered by code; never also in `been`. */
  wishlist: readonly CountryCode[];
}

/**
 * Cleans a nickname: control characters removed, spaces collapsed, trimmed and cut to
 * NICKNAME_MAX_LENGTH characters. Can return "" (the UI then says "Arkadaşın").
 */
export function cleanNickname(value: string): string {
  const cleaned = value
    .replace(/\p{Cc}|\p{Cf}/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
  return Array.from(cleaned).slice(0, NICKNAME_MAX_LENGTH).join('').trim();
}

/** The profile a user shares, built from their marks. */
export function toCompareProfile(nickname: string, marks: readonly CountryMark[]): CompareProfile {
  const all = normalizeMarks(marks);
  const codes = (keep: (m: CountryMark) => boolean) =>
    all
      .filter(keep)
      .map((m) => m.countryCode)
      .sort();
  return {
    nickname: cleanNickname(nickname),
    been: codes(isBeenThere),
    wishlist: codes((m) => m.status === 'wishlist'),
  };
}

/**
 * The query string of a compare link, without "?", e.g. `v=1&n=Ay%C5%9Fe&c=JP,TR&w=IS`.
 * Codes are plain A–Z, so the commas stay readable.
 */
export function compareQuery(profile: CompareProfile): string {
  const parts = [`v=${COMPARE_LINK_VERSION}`];
  const nickname = cleanNickname(profile.nickname);
  if (nickname) parts.push(`n=${encodeURIComponent(nickname)}`);
  if (profile.been.length) parts.push(`c=${profile.been.join(',')}`);
  if (profile.wishlist.length) parts.push(`w=${profile.wishlist.join(',')}`);
  return parts.join('&');
}

/** A query value as frameworks give it: a string, repeated values, or nothing. */
type QueryValue = string | readonly string[] | undefined;

export type CompareLinkResult =
  { ok: true; profile: CompareProfile } | { ok: false; reason: 'version' };

const first = (value: QueryValue) => (typeof value === 'string' ? value : value?.[0]);

/** Known, markable codes from a comma list; unknown ones are dropped, order by code. */
function codes(value: QueryValue): CountryCode[] {
  const raw = first(value) ?? '';
  const found = new Set<CountryCode>();
  for (const part of raw.split(',')) {
    const code = part.trim().toUpperCase();
    if (getMarkable(code)) found.add(code);
  }
  return [...found].sort();
}

/**
 * Reads a compare link's query (e.g. Next.js `searchParams`). Never throws (SPEC.md §5.12):
 * - `v` must be a whole number ≥ 1; anything else is a broken link (`reason: 'version'`);
 * - a newer `v` is still read for the fields this version knows, so old apps keep working;
 * - unknown codes are ignored; a code in both lists counts as been there.
 */
export function parseCompareQuery(query: Readonly<Record<string, QueryValue>>): CompareLinkResult {
  const version = Number(first(query.v));
  if (!Number.isInteger(version) || version < 1) return { ok: false, reason: 'version' };
  const been = codes(query.c);
  const beenSet = new Set(been);
  return {
    ok: true,
    profile: {
      nickname: cleanNickname(first(query.n) ?? ''),
      been,
      wishlist: codes(query.w).filter((code) => !beenSet.has(code)),
    },
  };
}

/** Countries only (Antarctica and other special regions left out), as on the stats card. */
export function countCountries(codes: readonly CountryCode[]): number {
  return codes.filter(isCountry).length;
}
