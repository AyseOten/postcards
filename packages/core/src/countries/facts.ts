import type { CountryCode } from '../types';
import { COUNTRY_FACTS } from './facts.generated';
import { CURATED_PHOTOS } from './photos.curated';

/**
 * A free photo with what its licence asks us to show: from Wikimedia Commons (ADR 0022) or a
 * hand-picked Unsplash photo served from our site (ADR 0030).
 */
export interface CountryPhoto {
  /** A copy up to 1920 px wide on upload.wikimedia.org, or `/photos/<code>.jpg` on our site. */
  url: string;
  /** The file's page on Commons or Unsplash, linked from the credit. */
  page: string;
  author: string;
  /** e.g. "CC BY-SA 4.0", "Public domain" or "Unsplash License". */
  licence: string;
  /** Size of that copy in pixels; a wide Wikivoyage banner is about 7:1. */
  width: number;
  height: number;
  /**
   * Where the subject is, as a CSS object-position ("82% 50%"), when the middle of a wide banner
   * is empty. Checked by hand (PHOTO_FOCUS); the middle is used otherwise.
   */
  focus?: string;
}

/**
 * Banners whose subject is far from the middle, so a crop to a card or a hero would show only
 * sky (checked by hand, 2026-12-07).
 */
export const PHOTO_FOCUS: Readonly<Record<string, string>> = {
  US: '82% 50%',
};

/**
 * What the country page shows from Wikidata (Phase 2 spec §5.1): the currency and a photo.
 * Imported through `@postcards/core/facts` on the server only.
 */
export interface CountryFacts {
  /** ISO 4217 codes, e.g. ["JPY"]. */
  currencies?: string[];
  photo?: CountryPhoto;
}

/** The fact sheet for a markable place, or an empty one when Wikidata had nothing. */
export function getCountryFacts(code: CountryCode): CountryFacts {
  const curated = CURATED_PHOTOS[code];
  const generated = COUNTRY_FACTS[code] ?? {};
  // A hand-picked Unsplash photo wins over the Commons one (ADR 0030).
  const facts: CountryFacts = curated
    ? {
        ...generated,
        photo: {
          url: `/photos/${code.toLowerCase()}.jpg`,
          page: `https://unsplash.com/photos/${curated.id}`,
          author: curated.author,
          licence: 'Unsplash License',
          width: curated.width,
          height: curated.height,
        },
      }
    : generated;
  const focus = PHOTO_FOCUS[code];
  return focus && facts.photo ? { ...facts, photo: { ...facts.photo, focus } } : facts;
}

export { FACTS_SOURCE_DATE } from './facts.generated';

/**
 * A copy `width` px wide (or the original when smaller): 960 for cards, 500 for stamps. Our own
 * Unsplash copies have a 640 px card copy. Shared by the web and the phone's stop cards.
 */
export function cardPhoto(photo: CountryPhoto, width: 960 | 500 = 960): string {
  if (photo.url.startsWith('/photos/')) return photo.url.replace(/\.jpg$/, '-640.jpg');
  const match = /\/(\d+)px-[^/]+$/.exec(photo.url);
  if (!match || photo.width <= width) return photo.url;
  return photo.url.replace(`/${match[1]}px-`, `/${width}px-`);
}
