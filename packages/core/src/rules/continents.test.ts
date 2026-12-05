import { listMarkable } from '../countries';
import { getContinentProgress } from './continents';

const mark = (countryCode: string, status: 'visited' | 'lived' | 'wishlist' = 'visited') => ({
  countryCode,
  status,
  createdAt: '2026-01-01T00:00:00.000Z',
});

describe('getContinentProgress', () => {
  it('lists all seven continents with totals that add up to every markable place', () => {
    const progress = getContinentProgress([]);
    expect(progress.map((p) => p.continent)).toEqual(['AF', 'AN', 'AS', 'EU', 'NA', 'OC', 'SA']);
    expect(progress.reduce((sum, p) => sum + p.total, 0)).toBe(listMarkable().length);
    expect(progress.every((p) => p.visited === 0)).toBe(true);
  });

  it('counts visited and lived, not the wishlist', () => {
    const progress = getContinentProgress([
      mark('FR'),
      mark('DE', 'lived'),
      mark('IT', 'wishlist'),
      mark('JP'),
    ]);
    expect(progress.find((p) => p.continent === 'EU')?.visited).toBe(2);
    expect(progress.find((p) => p.continent === 'AS')?.visited).toBe(1);
  });

  it('ignores unknown codes', () => {
    expect(getContinentProgress([mark('ZZ')]).every((p) => p.visited === 0)).toBe(true);
  });
});
