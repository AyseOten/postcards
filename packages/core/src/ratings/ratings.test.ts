import type { CountryMark } from '../types';
import {
  canRate,
  checkRating,
  isEmptyRating,
  RATING_CATEGORIES,
  tapScore,
  visibleRatings,
  type CountryRating,
} from './index';

const now = new Date('2026-12-06T12:00:00.000Z');
const mark = (countryCode: string, status: CountryMark['status']): CountryMark => ({
  countryCode,
  status,
  createdAt: '2026-01-01T00:00:00.000Z',
});
const jp: CountryRating = {
  countryCode: 'JP',
  scores: { shopping: 5, food: 4 },
  updatedAt: '2026-12-01T00:00:00.000Z',
};

describe('rating categories (Phase 2 spec §5.2)', () => {
  it('has the nine decided categories, the first four shown first on phones', () => {
    expect(RATING_CATEGORIES).toEqual([
      'shopping',
      'nature',
      'food',
      'culture',
      'budget',
      'transport',
      'kids',
      'cleanliness',
      'safety',
    ]);
  });
});

describe('canRate: only countries the user has been to', () => {
  it.each([
    ['visited', true],
    ['lived', true],
    ['wishlist', false],
  ] as const)('%s → %s', (status, expected) => {
    expect(canRate({ status })).toBe(expected);
  });

  it('an unmarked country cannot be rated', () => {
    expect(canRate(undefined)).toBe(false);
  });
});

describe('checkRating', () => {
  it('accepts a valid rating and returns a clean copy', () => {
    expect(checkRating({ ...jp, extra: 1 })).toEqual({ ok: true, rating: jp });
  });

  it('drops categories it does not know, so old data stays valid', () => {
    const result = checkRating({ ...jp, scores: { shopping: 5, nightlife: 3 } });
    expect(result).toEqual({ ok: true, rating: { ...jp, scores: { shopping: 5 } } });
  });

  it.each([0, 6, 2.5, '5', null])('rejects the score %p', (score) => {
    expect(checkRating({ ...jp, scores: { shopping: score } })).toEqual({
      ok: false,
      errors: ['invalid-score'],
    });
  });

  it('lists every reason at once', () => {
    expect(checkRating({ countryCode: 'GL', scores: [], updatedAt: 'dün' })).toEqual({
      ok: false,
      errors: ['unknown-country', 'invalid-updated-at', 'invalid-scores'],
    });
  });

  it('rejects something that is not an object', () => {
    expect(checkRating('JP')).toEqual({ ok: false, errors: ['not-an-object'] });
  });
});

describe('tapScore: one tap sets, the same tap clears', () => {
  it('sets a score on a country with no rating yet', () => {
    expect(tapScore(undefined, 'JP', 'shopping', 5, now)).toEqual({
      countryCode: 'JP',
      scores: { shopping: 5 },
      updatedAt: now.toISOString(),
    });
  });

  it('changes a score and keeps the others', () => {
    expect(tapScore(jp, 'JP', 'shopping', 3, now)?.scores).toEqual({ shopping: 3, food: 4 });
  });

  it('tapping the current score clears that category', () => {
    expect(tapScore(jp, 'JP', 'shopping', 5, now)?.scores).toEqual({ food: 4 });
  });

  it('clearing the last score leaves no rating to store', () => {
    const one: CountryRating = { ...jp, scores: { food: 4 } };
    expect(tapScore(one, 'JP', 'food', 4, now)).toBeUndefined();
  });

  it('never changes the rating it was given', () => {
    const before = JSON.parse(JSON.stringify(jp)) as typeof jp;
    tapScore(jp, 'JP', 'shopping', 5, now);
    expect(jp).toEqual(before);
  });
});

describe('visibleRatings: hidden, not deleted, when the mark goes away', () => {
  const es: CountryRating = { ...jp, countryCode: 'ES', scores: { nature: 4 } };

  it('shows ratings of visited and lived countries', () => {
    expect(visibleRatings([jp, es], [mark('JP', 'visited'), mark('ES', 'lived')])).toEqual([
      jp,
      es,
    ]);
  });

  it('hides the rating of a removed or wishlist country', () => {
    expect(visibleRatings([jp, es], [mark('ES', 'wishlist')])).toEqual([]);
  });

  it('shows it again when the country is marked again (undo)', () => {
    expect(visibleRatings([jp], [mark('JP', 'visited')])).toEqual([jp]);
  });

  it('never shows an empty rating', () => {
    expect(visibleRatings([{ ...jp, scores: {} }], [mark('JP', 'visited')])).toEqual([]);
    expect(isEmptyRating({ scores: {} })).toBe(true);
  });
});
