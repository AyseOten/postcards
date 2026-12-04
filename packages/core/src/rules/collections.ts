import { CONTINENTS, getMarkable, REGIONS, type RegionId } from '../countries';
import type { CountryMark } from '../types';
import { beenThereCountries, isBeenThere, normalizeMarks } from './marks';

export const COUNT_COLLECTIONS = [5, 10, 25, 50] as const;

export type CollectionId =
  `first-${(typeof COUNT_COLLECTIONS)[number]}` | 'all-continents' | RegionId;

export interface Collection {
  id: CollectionId;
  kind: 'count' | 'continents' | 'region';
  /** Progress so far, capped at target (e.g. 3 of 9). */
  current: number;
  target: number;
  /** current / target, 0–1. */
  progress: number;
  completed: boolean;
}

function collection(
  id: CollectionId,
  kind: Collection['kind'],
  reached: number,
  target: number,
): Collection {
  const current = Math.min(reached, target);
  return { id, kind, current, target, progress: current / target, completed: current >= target };
}

/**
 * Passport collections with progress (SPEC.md §5.5), computed from marks, never stored:
 * first 5/10/25/50 countries, all seven continents (Antarctica counts), and each region.
 */
export function getCollections(marks: readonly CountryMark[]): Collection[] {
  const countries = new Set(beenThereCountries(marks).map((m) => m.countryCode));
  const continents = new Set(
    normalizeMarks(marks)
      .filter(isBeenThere)
      .map((m) => getMarkable(m.countryCode)?.continent),
  );

  return [
    ...COUNT_COLLECTIONS.map((n) => collection(`first-${n}`, 'count', countries.size, n)),
    collection(
      'all-continents',
      'continents',
      CONTINENTS.filter((c) => continents.has(c)).length,
      CONTINENTS.length,
    ),
    ...REGIONS.map((region) =>
      collection(
        region.id,
        'region',
        region.countries.filter((code) => countries.has(code)).length,
        region.countries.length,
      ),
    ),
  ];
}
