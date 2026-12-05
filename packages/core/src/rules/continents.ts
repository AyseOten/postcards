import { CONTINENTS, getMarkable, getMarkableByContinent, type Continent } from '../countries';
import type { CountryMark } from '../types';

export interface ContinentProgress {
  continent: Continent;
  /** Visited or lived places on this continent. */
  visited: number;
  /** Markable places on this continent. */
  total: number;
}

/** "Avrupa 14/44" for every continent, in CONTINENTS order (SPEC.md §5.3). */
export function getContinentProgress(marks: readonly CountryMark[]): ContinentProgress[] {
  const visited = new Map<Continent, number>();
  for (const mark of marks) {
    if (mark.status === 'wishlist') continue;
    const continent = getMarkable(mark.countryCode)?.continent;
    if (continent) visited.set(continent, (visited.get(continent) ?? 0) + 1);
  }
  return CONTINENTS.map((continent) => ({
    continent,
    visited: visited.get(continent) ?? 0,
    total: getMarkableByContinent(continent).length,
  }));
}
