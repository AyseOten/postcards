import { CONTINENTS } from './continents';
import { getMarkableByContinent, isCountry, listCountries, listMarkable } from './index';
import { getWorldPercent } from './world';

/**
 * The world percentage counts 198 countries; the continent progress ("Avrupa 14/47") counts
 * every markable place. They must agree: the continent totals add up to the 198 countries plus
 * Antarctica, which is a continent but not a country (ADR 0005; the user's decision, 2026-12-05).
 */
describe('denominators', () => {
  const totals = CONTINENTS.map((c) => getMarkableByContinent(c).length);
  const sum = totals.reduce((a, b) => a + b, 0);

  it('adds up the continent totals to the 198 countries plus Antarctica', () => {
    expect(listCountries()).toHaveLength(198);
    expect(sum).toBe(199);
    expect(listMarkable()).toHaveLength(sum);
  });

  it('puts every country in exactly one continent', () => {
    const seen = CONTINENTS.flatMap((c) => getMarkableByContinent(c).map((p) => p.code));
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen.filter(isCountry)).toHaveLength(198);
  });

  it('has Antarctica as the only markable place outside the 198, alone on its continent', () => {
    expect(
      listMarkable()
        .filter((p) => !isCountry(p.code))
        .map((p) => p.code),
    ).toEqual(['AQ']);
    expect(getMarkableByContinent('AN').map((p) => p.code)).toEqual(['AQ']);
  });

  it('does not count Antarctica in the world percentage', () => {
    expect(getWorldPercent(['AQ'])).toBe(0);
    expect(getWorldPercent(listCountries().map((c) => c.code))).toBe(100);
  });
});
