import type { CountryCode } from '../types';
import { COUNTRY_FACTS } from './facts.generated';

/** A place name in both app languages. */
export interface LocalizedName {
  tr: string;
  en: string;
}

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
}

/**
 * A short fact sheet for a country page (Phase 2 spec §5.1), from Wikidata. Imported through
 * `@postcards/core/facts` on the server only: the full table is about 100 KB.
 */
export interface CountryFacts {
  capital?: LocalizedName;
  population?: number;
  /** ISO 4217 codes, e.g. ["JPY"]. */
  currencies?: string[];
  drives?: 'left' | 'right';
  /** e.g. "+81". */
  callingCode?: string;
  photo?: CountryPhoto;
}

/** The fact sheet for a markable place, or an empty one when Wikidata had nothing. */
export function getCountryFacts(code: CountryCode): CountryFacts {
  return COUNTRY_FACTS[code] ?? {};
}

export { FACTS_SOURCE_DATE } from './facts.generated';
