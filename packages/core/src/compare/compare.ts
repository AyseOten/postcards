import {
  getMarkable,
  getMarkableByContinent,
  CONTINENTS,
  REGIONS,
  type Continent,
  type RegionId,
} from '../countries';
import { getTravelStats, type TravelStats } from '../rules';
import type { CountryCode } from '../types';

/** One side of a comparison: been there (visited or lived) and wishlist codes. */
export interface CompareSide {
  been: readonly CountryCode[];
  wishlist: readonly CountryCode[];
}

/** The four groups on the compare map (SPEC.md §5.12); every list is ordered by code. */
export interface Comparison {
  /** Both of you have been there. */
  both: CountryCode[];
  /** Only "me" (the person looking) has been there. */
  onlyMe: CountryCode[];
  /** Only "them" (the friend in the link) has been there. */
  onlyThem: CountryCode[];
  /** Neither has been, both want to go: "Birlikte gidebileceğiniz 4 ülke". */
  bothWant: CountryCode[];
}

/**
 * Compares two people's maps. Pure and symmetric: swapping the sides swaps onlyMe and onlyThem.
 * A place one person has been to and the other wants is in onlyMe/onlyThem, not in bothWant.
 */
export function compareMaps(me: CompareSide, them: CompareSide): Comparison {
  const meBeen = new Set(me.been);
  const themBeen = new Set(them.been);
  const themWant = new Set(them.wishlist);
  const sorted = (codes: Iterable<CountryCode>) => [...new Set(codes)].sort();
  return {
    both: sorted(me.been.filter((code) => themBeen.has(code))),
    onlyMe: sorted(me.been.filter((code) => !themBeen.has(code))),
    onlyThem: sorted(them.been.filter((code) => !meBeen.has(code))),
    bothWant: sorted(
      me.wishlist.filter((code) => themWant.has(code) && !meBeen.has(code) && !themBeen.has(code)),
    ),
  };
}

/**
 * The map summary of one side of a compare link (countries, share of the world, continents,
 * most visited continent), counted like the user's own map. A link keeps no dates or
 * lived/visited split, so every place in `been` counts as visited.
 */
export function profileStats(profile: CompareSide): TravelStats {
  const at = '2000-01-01T00:00:00.000Z';
  return getTravelStats([
    ...profile.been.map((countryCode) => ({
      countryCode,
      status: 'visited' as const,
      createdAt: at,
    })),
    ...profile.wishlist.map((countryCode) => ({
      countryCode,
      status: 'wishlist' as const,
      createdAt: at,
    })),
  ]);
}

/**
 * How alike two maps are (2026-12-08 design, "%42 uyum"): the countries both have been to, as a
 * share of the countries either has been to (Jaccard), from 0 to 1. 0 when neither has been
 * anywhere. Symmetric.
 */
export function compatibility(me: CompareSide, them: CompareSide): number {
  const a = new Set(me.been);
  const b = new Set(them.been);
  const union = new Set([...a, ...b]);
  if (union.size === 0) return 0;
  let shared = 0;
  for (const code of a) if (b.has(code)) shared += 1;
  return shared / union.size;
}

/** One row of the continent comparison: how many of its countries each side has been to. */
export interface ContinentRow {
  continent: Continent;
  me: number;
  them: number;
  total: number;
}

/**
 * The continent comparison (2026-12-08 design): for every continent either side has been to, the
 * count for each, in the usual continent order. Places that are not markable are skipped.
 */
export function continentComparison(me: CompareSide, them: CompareSide): ContinentRow[] {
  const count = (codes: readonly string[]) => {
    const byContinent = new Map<Continent, number>();
    for (const code of new Set(codes)) {
      const continent = getMarkable(code)?.continent;
      if (continent) byContinent.set(continent, (byContinent.get(continent) ?? 0) + 1);
    }
    return byContinent;
  };
  const mine = count(me.been);
  const theirs = count(them.been);
  return CONTINENTS.filter((c) => mine.has(c) || theirs.has(c)).map((continent) => ({
    continent,
    me: mine.get(continent) ?? 0,
    them: theirs.get(continent) ?? 0,
    total: getMarkableByContinent(continent).length,
  }));
}

/**
 * Where the shared wishes cluster: the continent with the most "both want" countries, or
 * undefined with none (ties go to the first in continent order).
 */
export function sharedWishContinent(bothWant: readonly string[]): Continent | undefined {
  const byContinent = new Map<Continent, number>();
  for (const code of bothWant) {
    const continent = getMarkable(code)?.continent;
    if (continent) byContinent.set(continent, (byContinent.get(continent) ?? 0) + 1);
  }
  let best: Continent | undefined;
  for (const continent of CONTINENTS) {
    if ((byContinent.get(continent) ?? 0) > (best ? (byContinent.get(best) ?? 0) : 0))
      best = continent;
  }
  return best;
}

/**
 * The regions you have both travelled most (Stitch design, 2026-12-08: "İkiniz de Akdeniz ve
 * Kuzey rotalarını seviyorsunuz"): regions with at least one country you have both been to,
 * most shared first, ties in region order; at most `limit`.
 */
export function sharedRegions(both: readonly CountryCode[], limit = 2): RegionId[] {
  const shared = new Set(both);
  return REGIONS.map((region, index) => ({
    id: region.id,
    index,
    count: region.countries.filter((code) => shared.has(code)).length,
  }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count || a.index - b.index)
    .slice(0, limit)
    .map((r) => r.id);
}
