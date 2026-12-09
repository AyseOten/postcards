import {
  getPlaceName,
  getStamps,
  getTravelStats,
  normalizeMarks,
  type CountryCode,
  type CountryMark,
  type MarkStatus,
} from '@postcards/core';
import { format, type Locale, type Messages } from '@postcards/i18n';

/** Instagram post (4:5) and story (9:16), SPEC.md §5.6. */
export const CARD_FORMATS = {
  post: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
} as const;
export type CardFormat = keyof typeof CARD_FORMATS;

/** Flags shown on the card, newest first. */
export const CARD_STAMPS = 6;

export interface ShareCardModel {
  format: CardFormat;
  width: number;
  height: number;
  /** "SEYAHAT PASAPORTUM" */
  heading: string;
  /** Traveler title, e.g. "Sınır Avcısı". */
  title: string;
  /** Countries, world share and continents, as on the passport cover. */
  numbers: { value: string; label: string }[];
  /** The newest stamps (visited or lived countries), newest first. */
  stamps: CountryCode[];
  /** Their names in the card's language, for the postage stamps (2026-12-09). */
  stampNames: string[];
  /** How many more stamps there are beyond `stamps`. */
  moreStamps: number;
  /** Places painted on the map: been there only, never the wishlist (it may be private). */
  painted: { code: CountryCode; status: Exclude<MarkStatus, 'wishlist'> }[];
  /** Brand line at the bottom, e.g. "postcardsfrom.world". */
  footer: string;
}

/**
 * What the share card shows (SPEC.md §5.6). Pure, so the layout can be tested without a canvas.
 * Only been-there places and counts: no notes, years, dates, wishlist or upcoming trips.
 */
export function shareCardModel(
  marks: readonly CountryMark[],
  messages: Messages,
  locale: Locale,
  cardFormat: CardFormat,
  footer: string,
): ShareCardModel {
  const stats = getTravelStats(marks);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const stamps = getStamps(marks)
    .map((s) => s.countryCode)
    .reverse();
  return {
    format: cardFormat,
    ...CARD_FORMATS[cardFormat],
    heading: messages.passport.title,
    title: messages.titles[stats.title],
    numbers: [
      { value: number.format(stats.countriesVisited), label: messages.stats.countries },
      {
        value: format(messages.stats.worldValue, {
          percent: number.format(Math.min(100, stats.worldPercent)),
        }),
        label: messages.stats.world,
      },
      {
        value: format(messages.stats.continentsValue, {
          count: stats.continentsVisited.length,
          total: stats.continentTotal,
        }),
        label: messages.stats.continents,
      },
    ],
    stamps: stamps.slice(0, CARD_STAMPS),
    stampNames: stamps.slice(0, CARD_STAMPS).map((code) => getPlaceName(code)?.[locale] ?? code),
    moreStamps: Math.max(0, stamps.length - CARD_STAMPS),
    painted: normalizeMarks(marks).flatMap((m) =>
      m.status === 'wishlist' ? [] : [{ code: m.countryCode, status: m.status }],
    ),
    footer,
  };
}
