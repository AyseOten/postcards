import { getCelebrations } from './celebrations';
import { mark, marks } from './test-helpers';

describe('getCelebrations (SPEC.md §5.10)', () => {
  it('counts a new country without a full-screen moment when nothing else changed', () => {
    const before = marks(['TR', 'FR']);
    const result = getCelebrations(before, [...before, mark('DE')]);
    expect(result.newCountry).toEqual({ code: 'DE', count: 3 });
    expect(result.moments).toEqual([]);
  });

  it('celebrates the first country with a title and a continent', () => {
    const result = getCelebrations([], [mark('JP')]);
    expect(result.newCountry).toEqual({ code: 'JP', count: 1 });
    expect(result.moments.map((m) => m.key)).toEqual(['title:weekend-explorer', 'continent:AS']);
  });

  it('puts a completed collection before the title it comes with', () => {
    const before = marks(['TR', 'FR', 'DE', 'IT']);
    const result = getCelebrations(before, [...before, mark('ES')]);
    expect(result.moments.map((m) => m.key)).toEqual([
      'collection:first-5',
      'title:passport-collector',
    ]);
  });

  it('numbers a new continent by how many continents are reached', () => {
    // Türkiye counts as Asia, so TR + FR are two continents.
    const before = marks(['TR', 'FR']);
    const [moment] = getCelebrations(before, [...before, mark('BR')]).moments;
    expect(moment).toEqual({ kind: 'continent', continent: 'SA', count: 3, key: 'continent:SA' });
  });

  it('celebrates Antarctica as a continent but not as a country', () => {
    const before = marks(['TR']);
    const result = getCelebrations(before, [...before, mark('AQ')]);
    expect(result.newCountry).toBeUndefined();
    expect(result.moments.map((m) => m.key)).toEqual(['continent:AN']);
  });

  it('does not celebrate a removal, a status change between visited and lived, or a wish', () => {
    const turkey = mark('TR');
    const france = mark('FR');
    const before = [turkey, france];
    expect(getCelebrations(before, [france])).toEqual({ moments: [] });
    expect(getCelebrations(before, [turkey, { ...france, status: 'lived' }])).toEqual({
      moments: [],
    });
    expect(getCelebrations(before, [...before, mark('JP', 'wishlist')])).toEqual({ moments: [] });
  });

  it('celebrates a wish that becomes a visit', () => {
    const wish = mark('BR', 'wishlist');
    const turkey = mark('TR');
    const result = getCelebrations([turkey, wish], [turkey, { ...wish, status: 'visited' }]);
    expect(result.newCountry?.code).toBe('BR');
    expect(result.moments.map((m) => m.key)).toEqual(['continent:SA']);
  });

  it('leaves out moments that were already celebrated', () => {
    const before = marks(['TR', 'FR', 'DE', 'IT']);
    const result = getCelebrations(
      before,
      [...before, mark('ES')],
      new Set(['collection:first-5']),
    );
    expect(result.moments.map((m) => m.key)).toEqual(['title:passport-collector']);
  });
});
