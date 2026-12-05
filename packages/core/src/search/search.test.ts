import { foldForSearch, searchMarkable } from './index';

const codes = (query: string) => searchMarkable(query).map((c) => c.code);

describe('foldForSearch', () => {
  it('ignores case, Turkish dots and accents', () => {
    expect(foldForSearch('İSTANBUL')).toBe('istanbul');
    expect(foldForSearch('Istanbul')).toBe('istanbul');
    expect(foldForSearch('Côte d’Ivoire')).toBe('cote d ivoire');
    expect(foldForSearch('  Türkiye ')).toBe('turkiye');
  });
});

describe('searchMarkable (SPEC.md §5.3)', () => {
  it.each(['japonya', 'Japan', 'JAPONYA', 'japon'])('finds Japan for "%s"', (query) => {
    expect(codes(query)[0]).toBe('JP');
  });

  it('finds Türkiye with or without Turkish letters', () => {
    expect(codes('turkiye')).toContain('TR');
    expect(codes('TÜRKİYE')).toContain('TR');
  });

  it('puts names starting with the query first', () => {
    const found = codes('al');
    expect(found.indexOf('DE')).toBeGreaterThan(-1); // Almanya
    expect(found.indexOf('DE')).toBeLessThan(
      found.indexOf('NL') === -1 ? Infinity : found.indexOf('NL'),
    );
  });

  it('finds Antarctica, which is markable', () => {
    expect(codes('antarktika')).toEqual(['AQ']);
  });

  it('returns nothing for an empty query or no match', () => {
    expect(codes('   ')).toEqual([]);
    expect(codes('zzzz')).toEqual([]);
  });
});
