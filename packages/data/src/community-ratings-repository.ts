import { checkCommunityScores, type CommunityScore, type CountryCode } from '@postcards/core';

/** How long an answer is kept in memory before it is asked for again. */
export const COMMUNITY_FRESH_MS = 60 * 60 * 1000;

/**
 * Everyone's averages for a country (Phase 2 spec §6, ADR 0037). Read-only and the same for
 * every user, so nothing about the user goes into the request. Without a network the answer is
 * undefined and the UI leaves the community line out ("Henüz yeterli puan yok" would be wrong).
 */
export interface CommunityRatingsRepository {
  /** Categories with enough raters; `undefined` when the server could not be reached. */
  forCountry(code: CountryCode): Promise<CommunityScore[] | undefined>;
}

/** The part of `fetch` used here, so this package needs no DOM types. */
export type JsonFetcher = (url: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

const defaultFetcher: JsonFetcher = (url) => {
  const f = (globalThis as { fetch?: JsonFetcher }).fetch;
  return f ? f(url) : Promise.reject(new Error('no network'));
};

/** Reads the web's /api/community-ratings route (web: same site; phone: apiUrl). */
export class HttpCommunityRatingsRepository implements CommunityRatingsRepository {
  private readonly cache = new Map<CountryCode, { at: number; scores: CommunityScore[] }>();

  constructor(
    /** The full URL for a country, e.g. `/api/community-ratings?country=JP`. */
    private readonly urlFor: (code: CountryCode) => string = (code) =>
      `/api/community-ratings?country=${encodeURIComponent(code)}`,
    private readonly fetcher: JsonFetcher = defaultFetcher,
    private readonly now: () => number = Date.now,
  ) {}

  async forCountry(code: CountryCode): Promise<CommunityScore[] | undefined> {
    const cached = this.cache.get(code);
    if (cached && this.now() - cached.at < COMMUNITY_FRESH_MS) return cached.scores;
    try {
      const response = await this.fetcher(this.urlFor(code));
      if (!response.ok) return cached?.scores;
      const scores = checkCommunityScores(await response.json());
      this.cache.set(code, { at: this.now(), scores });
      return scores;
    } catch {
      return cached?.scores;
    }
  }
}
