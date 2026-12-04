import { CONTINENTS, getMarkable, getWorldPercent, type Continent } from '../countries';
import type { CountryCode, CountryMark } from '../types';
import { beenThereCountries, byCreatedAt, isBeenThere, normalizeMarks } from './marks';
import { getTravelerTitle, type TravelerTitleId } from './titles';

export interface TravelStats {
  /** Countries visited or lived in (special regions such as Antarctica excluded). */
  countriesVisited: number;
  /** 0–100, not rounded; out of the 198 countries (ADR 0005). */
  worldPercent: number;
  /** Continents with at least one visited/lived place, in CONTINENTS order. Antarctica counts. */
  continentsVisited: readonly Continent[];
  continentTotal: number;
  /** Continent with the most visited/lived places; a tie goes to the one reached first. */
  mostVisitedContinent?: Continent;
  /** Earliest first-visit year among visited/lived marks that have one. */
  firstTripYear?: number;
  /** The most recently added visited/lived country. */
  latestCountry?: CountryCode;
  livedCount: number;
  /** Wishlist marks (any markable place). */
  wishlistCount: number;
  title: TravelerTitleId;
}

/** Travel stats computed from marks (SPEC.md §5.4). Nothing is stored. */
export function getTravelStats(marks: readonly CountryMark[]): TravelStats {
  const all = normalizeMarks(marks);
  const beenThere = all.filter(isBeenThere);
  const countries = beenThereCountries(all);

  // Continents: count places and remember when each continent was first reached.
  const perContinent = new Map<Continent, { count: number; firstAt: string }>();
  for (const mark of [...beenThere].sort(byCreatedAt)) {
    const continent = getMarkable(mark.countryCode)?.continent;
    if (!continent) continue;
    const entry = perContinent.get(continent);
    if (entry) entry.count += 1;
    else perContinent.set(continent, { count: 1, firstAt: mark.createdAt });
  }
  let mostVisitedContinent: Continent | undefined;
  for (const [continent, entry] of perContinent) {
    const best = mostVisitedContinent && perContinent.get(mostVisitedContinent);
    if (
      !best ||
      entry.count > best.count ||
      (entry.count === best.count && entry.firstAt < best.firstAt)
    ) {
      mostVisitedContinent = continent;
    }
  }

  const years = beenThere
    .map((m) => m.firstVisitYear)
    .filter((year): year is number => typeof year === 'number' && Number.isInteger(year));

  const latest = [...countries].sort(byCreatedAt).at(-1);

  return {
    countriesVisited: countries.length,
    worldPercent: getWorldPercent(countries.map((m) => m.countryCode)),
    continentsVisited: CONTINENTS.filter((c) => perContinent.has(c)),
    continentTotal: CONTINENTS.length,
    ...(mostVisitedContinent ? { mostVisitedContinent } : {}),
    ...(years.length ? { firstTripYear: Math.min(...years) } : {}),
    ...(latest ? { latestCountry: latest.countryCode } : {}),
    livedCount: countries.filter((m) => m.status === 'lived').length,
    wishlistCount: all.filter((m) => m.status === 'wishlist').length,
    title: getTravelerTitle(countries.length),
  };
}
