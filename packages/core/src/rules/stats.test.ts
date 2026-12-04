import { getTravelStats } from './stats';
import { mark, marks } from './test-helpers';

describe('getTravelStats (SPEC.md §5.4)', () => {
  it('starts empty', () => {
    expect(getTravelStats([])).toEqual({
      countriesVisited: 0,
      worldPercent: 0,
      continentsVisited: [],
      continentTotal: 7,
      livedCount: 0,
      wishlistCount: 0,
      title: 'ready',
    });
  });

  it('counts visited and lived as countries visited (ADR 0007)', () => {
    const stats = getTravelStats([mark('TR', 'lived'), mark('JP'), mark('BR', 'wishlist')]);
    expect(stats.countriesVisited).toBe(2);
    expect(stats.livedCount).toBe(1);
    expect(stats.wishlistCount).toBe(1);
    expect(stats.title).toBe('weekend-explorer');
  });

  it('uses 198 as the world total', () => {
    expect(getTravelStats(marks(['TR', 'XN'])).worldPercent).toBeCloseTo(200 / 198);
  });

  it('counts Antarctica for continents but not as a country (ADR 0005)', () => {
    const stats = getTravelStats([mark('AQ'), mark('TR')]);
    expect(stats.countriesVisited).toBe(1);
    expect(stats.worldPercent).toBeCloseTo(100 / 198);
    expect(stats.continentsVisited).toEqual(['AN', 'AS']);
  });

  it('lists continents in the fixed CONTINENTS order', () => {
    const stats = getTravelStats(marks(['JP', 'BR', 'FR', 'EG', 'AU', 'US']));
    expect(stats.continentsVisited).toEqual(['AF', 'AS', 'EU', 'NA', 'OC', 'SA']);
  });

  it('finds the most visited continent', () => {
    const stats = getTravelStats(marks(['JP', 'FR', 'IT', 'ES']));
    expect(stats.mostVisitedContinent).toBe('EU');
  });

  it('breaks a tie by the continent reached first (ADR 0007)', () => {
    expect(getTravelStats(marks(['FR', 'JP', 'IT', 'CN'])).mostVisitedContinent).toBe('EU');
    expect(getTravelStats(marks(['JP', 'FR', 'IT', 'CN'])).mostVisitedContinent).toBe('AS');
  });

  it('takes the earliest first-visit year from visited and lived marks only', () => {
    const stats = getTravelStats([
      mark('TR', 'lived', { firstVisitYear: 1992 }),
      mark('JP', 'visited', { firstVisitYear: 2018 }),
      mark('BR', 'wishlist', { firstVisitYear: 1980 }),
      mark('FR'),
    ]);
    expect(stats.firstTripYear).toBe(1992);
  });

  it('has no first trip year when none is set', () => {
    expect(getTravelStats(marks(['TR'])).firstTripYear).toBeUndefined();
  });

  it('takes the latest visited/lived country, ignoring wishlist and Antarctica (ADR 0007)', () => {
    const stats = getTravelStats([
      mark('TR'),
      mark('JP', 'lived'),
      mark('BR', 'wishlist'),
      mark('AQ'),
    ]);
    expect(stats.latestCountry).toBe('JP');
  });

  it('uses the newest mark when a country was marked twice', () => {
    const stats = getTravelStats([mark('TR', 'visited'), mark('TR', 'wishlist')]);
    expect(stats.countriesVisited).toBe(0);
    expect(stats.wishlistCount).toBe(1);
  });

  it('gives the title from the country count', () => {
    const fifteen = [
      'TR',
      'JP',
      'FR',
      'IT',
      'ES',
      'DE',
      'GR',
      'PT',
      'NL',
      'BE',
      'AT',
      'CH',
      'CZ',
      'HU',
      'PL',
    ];
    expect(getTravelStats(marks(fifteen)).title).toBe('border-hunter');
  });
});
