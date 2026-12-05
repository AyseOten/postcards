import type { CountryCode } from '../types';

/**
 * Schengen area members (SPEC.md §5.2, §5.5): 25 EU countries plus Iceland, Liechtenstein,
 * Norway and Switzerland. Source: European Commission, "Schengen Area" (home-affairs.ec.europa.eu),
 * checked 2026-12-04. Monaco, San Marino and Vatican have open borders but are not members.
 * Cyprus and Ireland are EU members outside the area. Update this list and the date together.
 */
export const SCHENGEN_MEMBERS: readonly CountryCode[] = [
  'AT',
  'BE',
  'BG',
  'CH',
  'CZ',
  'DE',
  'DK',
  'EE',
  'ES',
  'FI',
  'FR',
  'GR',
  'HR',
  'HU',
  'IS',
  'IT',
  'LI',
  'LT',
  'LU',
  'LV',
  'MT',
  'NL',
  'NO',
  'PL',
  'PT',
  'RO',
  'SE',
  'SI',
  'SK',
];

const MEMBERS = new Set(SCHENGEN_MEMBERS);

/** True for a member of the Schengen area. */
export function isSchengen(code: CountryCode): boolean {
  return MEMBERS.has(code);
}
