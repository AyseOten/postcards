import { beenThereCountries, isBeenThere, normalizeMarks } from './marks';
import { mark } from './test-helpers';

describe('normalizeMarks', () => {
  it('drops unknown codes and statuses', () => {
    const result = normalizeMarks([
      mark('TR'),
      mark('XX'),
      mark('GL'), // territory, not markable
      { ...mark('JP'), status: 'been' as never },
    ]);
    expect(result.map((m) => m.countryCode)).toEqual(['TR']);
  });

  it('keeps the most recent mark per country', () => {
    const result = normalizeMarks([mark('TR', 'wishlist'), mark('TR', 'lived')]);
    expect(result).toHaveLength(1);
    expect(result[0]?.status).toBe('lived');
  });

  it('keeps the most recent mark even if it comes first in the list', () => {
    const older = mark('TR', 'wishlist');
    const newer = mark('TR', 'visited');
    expect(normalizeMarks([newer, older])[0]?.status).toBe('visited');
  });
});

describe('isBeenThere (ADR 0007)', () => {
  it('counts visited and lived, not wishlist', () => {
    expect(isBeenThere(mark('TR', 'visited'))).toBe(true);
    expect(isBeenThere(mark('TR', 'lived'))).toBe(true);
    expect(isBeenThere(mark('TR', 'wishlist'))).toBe(false);
  });
});

describe('beenThereCountries', () => {
  it('leaves out wishlist marks and Antarctica', () => {
    const result = beenThereCountries([mark('TR'), mark('JP', 'wishlist'), mark('AQ')]);
    expect(result.map((m) => m.countryCode)).toEqual(['TR']);
  });
});
