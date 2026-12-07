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
