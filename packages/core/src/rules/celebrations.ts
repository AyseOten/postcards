import type { Continent } from '../countries';
import type { CountryCode, CountryMark } from '../types';
import { beenThereCountries } from './marks';
import { getCollections, type CollectionId } from './collections';
import { getTravelStats } from './stats';
import { TRAVELER_TITLES, type TravelerTitleId } from './titles';

/** One reason to celebrate after a mark (SPEC.md §5.10). */
export type Celebration =
  | { kind: 'collection'; id: CollectionId; key: string }
  | { kind: 'title'; title: TravelerTitleId; key: string }
  | { kind: 'continent'; continent: Continent; count: number; key: string };

export interface CelebrationResult {
  /** The new country count when a country was added ("24. ülke"); not a full-screen moment. */
  newCountry?: { code: CountryCode; count: number };
  /**
   * Full-screen moments, most important first: completed collections, a title up, a new
   * continent. Each has a stable `key` so it is celebrated once (see `celebrated`).
   */
  moments: Celebration[];
}

const titleRank = (title: TravelerTitleId) => TRAVELER_TITLES.findIndex((t) => t.id === title);

/**
 * What a change from `before` to `after` earned (SPEC.md §5.10). Pure: the caller decides when
 * to ask (only after the user's own mark; never on load, for sample marks or for a removal).
 * Moments whose key is in `celebrated` were shown before and are left out, so removing and
 * re-adding a country does not celebrate the same collection twice.
 */
export function getCelebrations(
  before: readonly CountryMark[],
  after: readonly CountryMark[],
  celebrated: ReadonlySet<string> = new Set(),
): CelebrationResult {
  const was = getTravelStats(before);
  const now = getTravelStats(after);
  const moments: Celebration[] = [];

  const done = new Set(
    getCollections(before)
      .filter((c) => c.completed)
      .map((c) => c.id),
  );
  for (const c of getCollections(after)) {
    if (c.completed && !done.has(c.id)) {
      moments.push({ kind: 'collection', id: c.id, key: `collection:${c.id}` });
    }
  }

  if (titleRank(now.title) > titleRank(was.title)) {
    moments.push({ kind: 'title', title: now.title, key: `title:${now.title}` });
  }

  const reached = new Set(was.continentsVisited);
  for (const continent of now.continentsVisited) {
    if (!reached.has(continent)) {
      moments.push({
        kind: 'continent',
        continent,
        count: now.continentsVisited.length,
        key: `continent:${continent}`,
      });
    }
  }

  // The country that is new in `after` (a wish turned into a visit keeps its old createdAt).
  const had = new Set(beenThereCountries(before).map((m) => m.countryCode));
  const code = beenThereCountries(after).find((m) => !had.has(m.countryCode))?.countryCode;
  const added = code ? { newCountry: { code, count: now.countriesVisited } } : {};
  return { ...added, moments: moments.filter((m) => !celebrated.has(m.key)) };
}
