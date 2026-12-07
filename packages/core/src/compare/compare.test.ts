import { compareMaps, profileStats } from './compare';

describe('compareMaps (SPEC.md §5.12)', () => {
  const me = { been: ['TR', 'JP', 'FR'], wishlist: ['IS', 'PE', 'NO'] };
  const them = { been: ['TR', 'PE', 'IT'], wishlist: ['IS', 'NO', 'FR', 'MX'] };

  it('splits two maps into four groups, ordered by code', () => {
    expect(compareMaps(me, them)).toEqual({
      both: ['TR'],
      onlyMe: ['FR', 'JP'],
      onlyThem: ['IT', 'PE'],
      // PE: I want it but they have been, so it is not a "together" country.
      bothWant: ['IS', 'NO'],
    });
  });

  it('is symmetric: swapping the sides swaps only-me and only-them', () => {
    const forward = compareMaps(me, them);
    const back = compareMaps(them, me);
    expect(back.both).toEqual(forward.both);
    expect(back.bothWant).toEqual(forward.bothWant);
    expect(back.onlyMe).toEqual(forward.onlyThem);
    expect(back.onlyThem).toEqual(forward.onlyMe);
  });

  it('works when one side is empty, e.g. a friend who has not marked anything yet', () => {
    expect(compareMaps({ been: [], wishlist: [] }, them)).toEqual({
      both: [],
      onlyMe: [],
      onlyThem: ['IT', 'PE', 'TR'],
      bothWant: [],
    });
  });

  it('never lists a place twice when the input repeats codes', () => {
    expect(compareMaps({ been: ['TR', 'TR'], wishlist: [] }, { been: [], wishlist: [] })).toEqual({
      both: [],
      onlyMe: ['TR'],
      onlyThem: [],
      bothWant: [],
    });
  });
});

describe('profileStats (SPEC.md §5.12)', () => {
  it('counts one side of a link like a map: countries, world share, continents', () => {
    const stats = profileStats({ been: ['TR', 'JP', 'FR', 'DE'], wishlist: ['IS', 'PE'] });
    expect(stats.countriesVisited).toBe(4);
    expect([...stats.continentsVisited].sort()).toEqual(['AS', 'EU']);
    expect(stats.mostVisitedContinent).toBe('EU');
    expect(stats.worldPercent).toBeGreaterThan(0);
  });

  it('is empty for a side with nothing marked', () => {
    const stats = profileStats({ been: [], wishlist: ['IS'] });
    expect(stats.countriesVisited).toBe(0);
    expect(stats.continentsVisited).toEqual([]);
  });
});
