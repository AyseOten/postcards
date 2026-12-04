import type { CountryMark, MarkStatus } from '../types';

let clock = 0;

/** A mark with an increasing createdAt, so the order of calls is the order of marking. */
export function mark(
  countryCode: string,
  status: MarkStatus = 'visited',
  extra: Partial<CountryMark> = {},
): CountryMark {
  clock += 1;
  const createdAt = new Date(Date.UTC(2026, 0, 1, 0, 0, clock)).toISOString();
  return { countryCode, status, createdAt, ...extra };
}

export function marks(codes: readonly string[], status: MarkStatus = 'visited'): CountryMark[] {
  return codes.map((code) => mark(code, status));
}
