import type { CountryCode } from '../types';

/**
 * Countries that few travellers reach, whose passport stamp gets a thin gold edge (ADR 0025).
 * A hand-made draft (2026-12-07) from the places usually named as the least visited: small,
 * remote island states and hard-to-reach countries. To be checked against UN Tourism arrival
 * figures before launch. Not a judgement of a country; only how rare a stamp is.
 */
export const RARE_COUNTRIES: ReadonlySet<CountryCode> = new Set([
  'TV', // Tuvalu
  'NR', // Nauru
  'KI', // Kiribati
  'MH', // Marshall Islands
  'FM', // Micronesia
  'SB', // Solomon Islands
  'ST', // São Tomé and Príncipe
  'KM', // Comoros
  'TL', // Timor-Leste
  'SS', // South Sudan
  'ER', // Eritrea
  'TM', // Turkmenistan
  'CF', // Central African Republic
  'TD', // Chad
]);

/** True when the country's stamp is a rare one. */
export function isRareCountry(code: CountryCode): boolean {
  return RARE_COUNTRIES.has(code);
}
