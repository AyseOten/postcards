import type { CountryCode } from '../types';

/** Text in both app languages. Curated content is written by hand (Phase 2 spec §5.7). */
export interface CuratedText {
  tr: string;
  en: string;
}

/** "YYYY-MM": when the content was last checked; shown as "Son kontrol: Aralık 2026". */
export type CheckedMonth = `${number}-${number}`;

/** A "Postcards önerileri" list for a country: suggestions the user can copy into their own. */
export interface CuratedList {
  countryCode: CountryCode;
  kind: 'buy' | 'eat' | 'see';
  items: { name: CuratedText; note?: CuratedText }[];
  checked: CheckedMonth;
}

/** In screen order: when to go and the rules with fines come first, as they matter most. */
export const TIP_TOPICS = [
  'visa',
  'season',
  'laws',
  'dress',
  'tickets',
  'money',
  'transport',
  'customs',
] as const;
export type TipTopic = (typeof TIP_TOPICS)[number];

/** A "Bilmen gerekenler" tip (Phase 2 spec §5.7a). */
export interface CuratedTip {
  countryCode: CountryCode;
  topic: TipTopic;
  text: CuratedText;
  /** An official source where one exists (visa rules, dress codes). */
  link?: string;
  /** Visa notes are written for one passport; none means the tip is for everyone. */
  passport?: CountryCode;
  /** Visa notes only: a few words for the "Kısaca" tile, e.g. "Schengen vizesi gerekir". */
  summary?: CuratedText;
  checked: CheckedMonth;
}
