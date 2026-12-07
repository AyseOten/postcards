import type { CountryCode } from '../types';
import { COUNTRY_FACTS } from './facts.generated';

/** A free photo from Wikimedia Commons, with what its licence asks us to show (ADR 0022). */
export interface CountryPhoto {
  /** A copy up to 1920 px wide on upload.wikimedia.org. */
  url: string;
  /** The file's page on Commons, linked from the credit. */
  page: string;
  author: string;
  /** e.g. "CC BY-SA 4.0" or "Public domain". */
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
  const facts = COUNTRY_FACTS[code] ?? {};
  const focus = PHOTO_FOCUS[code];
  return focus && facts.photo ? { ...facts, photo: { ...facts.photo, focus } } : facts;
}

export { FACTS_SOURCE_DATE } from './facts.generated';
