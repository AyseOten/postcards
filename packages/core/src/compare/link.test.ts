import { mark } from '../rules/test-helpers';
import {
  cleanNickname,
  compareQuery,
  countCountries,
  NICKNAME_MAX_LENGTH,
  parseCompareQuery,
  toCompareProfile,
} from './link';

/** Splits a query string the way a framework would, for round-trip tests. */
function asRecord(query: string): Record<string, string> {
  return Object.fromEntries(
    query.split('&').map((pair) => {
      const [key = '', value = ''] = pair.split('=');
      return [key, decodeURIComponent(value)];
    }),
  );
}

describe('cleanNickname', () => {
  it('trims, collapses spaces and drops control characters', () => {
    expect(cleanNickname('  Ayşe \n  Öten​ ')).toBe('Ayşe Öten');
  });

  it(`cuts to ${NICKNAME_MAX_LENGTH} characters, counting emoji and Turkish letters as one`, () => {
    expect(cleanNickname('ğ'.repeat(25))).toHaveLength(NICKNAME_MAX_LENGTH);
    expect(Array.from(cleanNickname('🌍'.repeat(25)))).toHaveLength(NICKNAME_MAX_LENGTH);
  });
});

describe('toCompareProfile (SPEC.md §5.12 privacy)', () => {
  it('keeps only codes: been there (visited or lived) and wishlist, ordered by code', () => {
    const profile = toCompareProfile('Ayşe', [
      mark('TR', 'lived', { note: 'gizli not', firstVisitYear: 1990 }),
      mark('JP', 'visited'),
      mark('IS', 'wishlist'),
      mark('XX', 'visited'),
    ]);
    expect(profile).toEqual({ nickname: 'Ayşe', been: ['JP', 'TR'], wishlist: ['IS'] });
  });
});

describe('compare link query', () => {
  it('writes version, nickname and both lists, and reads them back', () => {
    const profile = { nickname: 'Ayşe & Can', been: ['JP', 'PE', 'TR'], wishlist: ['IS', 'NO'] };
    const query = compareQuery(profile);
    expect(query).toBe('v=1&n=Ay%C5%9Fe%20%26%20Can&c=JP,PE,TR&w=IS,NO');
    expect(parseCompareQuery(asRecord(query))).toEqual({ ok: true, profile });
  });

  it('never carries notes, years or dates', () => {
    const query = compareQuery(
      toCompareProfile('Ayşe', [mark('TR', 'visited', { note: 'secret', firstVisitYear: 2019 })]),
    );
    expect(query).toBe('v=1&n=Ay%C5%9Fe&c=TR');
    expect(query).not.toMatch(/secret|2019|2026/);
  });

  it('leaves out empty parts', () => {
    expect(compareQuery({ nickname: ' ', been: [], wishlist: [] })).toBe('v=1');
  });

  it.each([{}, { v: '' }, { v: '0' }, { v: 'abc' }, { v: '1.5' }])(
    'treats a missing or wrong version as a broken link: %p',
    (query) => {
      expect(parseCompareQuery(query)).toEqual({ ok: false, reason: 'version' });
    },
  );

  it('ignores unknown codes, repeats and case, and reads a newer version', () => {
    expect(
      parseCompareQuery({ v: '2', n: 'Can', c: 'jp,ZZ,JP, tr ,', w: 'is,123', x: 'new' }),
    ).toEqual({
      ok: true,
      profile: { nickname: 'Can', been: ['JP', 'TR'], wishlist: ['IS'] },
    });
  });

  it('counts a code in both lists as been there, and takes the first of repeated values', () => {
    expect(parseCompareQuery({ v: ['1', '9'], c: ['JP', 'TR'], w: 'JP,IS' })).toEqual({
      ok: true,
      profile: { nickname: '', been: ['JP'], wishlist: ['IS'] },
    });
  });

  it('cleans and cuts a long nickname from the link', () => {
    const result = parseCompareQuery({ v: '1', n: `  ${'a'.repeat(40)}\u0000 ` });
    expect(result.ok && result.profile.nickname).toBe('a'.repeat(NICKNAME_MAX_LENGTH));
  });
});

describe('countCountries', () => {
  it('leaves Antarctica out, like the stats card', () => {
    expect(countCountries(['AQ', 'JP', 'TR'])).toBe(2);
  });
});
