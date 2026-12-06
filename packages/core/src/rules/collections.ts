import { CONTINENTS, getMarkable, REGIONS, SCHENGEN_MEMBERS, type RegionId } from '../countries';
import type { CountryCode, CountryMark } from '../types';
import { beenThereCountries, byCreatedAt, isBeenThere, normalizeMarks } from './marks';

export const COUNT_COLLECTIONS = [5, 10, 25, 50] as const;

export type CollectionId =
  `first-${(typeof COUNT_COLLECTIONS)[number]}` | 'all-continents' | RegionId | 'schengen';

export interface Collection {
  id: CollectionId;
  kind: 'count' | 'continents' | 'region' | 'schengen';
  /** Progress so far, capped at target (e.g. 3 of 9). */
  current: number;
  target: number;
  /** current / target, 0–1. */
  progress: number;
  completed: boolean;
  /** When it was completed: the time of the mark that completed it (ISO 8601). */
  completedAt?: string;
  /** Member countries still to visit (regions and Schengen), in list order. */
  missing: readonly CountryCode[];
}

function collection(
  id: CollectionId,
  kind: Collection['kind'],
  /** The times at which each step towards the target was reached, oldest first. */
  steps: readonly string[],
  target: number,
  missing: readonly CountryCode[] = [],
): Collection {
  const current = Math.min(steps.length, target);
  const completed = current >= target;
  return {
    id,
    kind,
    current,
    target,
    progress: current / target,
    completed,
    ...(completed ? { completedAt: steps[target - 1] } : {}),
    missing,
  };
}

/**
 * Passport collections with progress (SPEC.md §5.5), computed from marks, never stored:
 * first 5/10/25/50 countries, all seven continents (Antarctica counts), each region and the
 * Schengen area. Completed collections carry the time they were completed; regions and
 * Schengen list the member countries still missing.
 */
export function getCollections(marks: readonly CountryMark[]): Collection[] {
  const countries = beenThereCountries(marks).sort(byCreatedAt);
  const been = new Map(countries.map((m) => [m.countryCode, m.createdAt]));
  const times = (codes: readonly CountryCode[]) =>
    codes
      .map((code) => been.get(code))
      .filter((t): t is string => t !== undefined)
      .sort();

  // First time each continent was reached (Antarctica included).
  const firstByContinent = new Map<string, string>();
  for (const mark of normalizeMarks(marks).filter(isBeenThere).sort(byCreatedAt)) {
    const continent = getMarkable(mark.countryCode)?.continent;
    if (continent && !firstByContinent.has(continent)) {
      firstByContinent.set(continent, mark.createdAt);
    }
  }

  const group = (id: CollectionId, kind: Collection['kind'], members: readonly CountryCode[]) =>
    collection(
      id,
      kind,
      times(members),
      members.length,
      members.filter((code) => !been.has(code)),
    );

  return [
    ...COUNT_COLLECTIONS.map((n) =>
      collection(
        `first-${n}`,
        'count',
        countries.map((m) => m.createdAt),
        n,
      ),
    ),
    collection(
      'all-continents',
      'continents',
      CONTINENTS.map((c) => firstByContinent.get(c))
        .filter((t): t is string => t !== undefined)
        .sort(),
      CONTINENTS.length,
    ),
    ...REGIONS.map((region) => group(region.id, 'region', region.countries)),
    group('schengen', 'schengen', SCHENGEN_MEMBERS),
  ];
}
