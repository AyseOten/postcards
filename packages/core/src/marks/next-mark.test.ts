import type { CountryMark } from '../types';
import { nextMark } from './next-mark';

const now = new Date('2026-12-04T12:00:00.000Z');
const earlier = '2026-01-01T00:00:00.000Z';

describe('nextMark (ADR 0009)', () => {
  it('creates a new mark now', () => {
    expect(nextMark(undefined, 'TR', 'visited', now)).toEqual({
      countryCode: 'TR',
      status: 'visited',
      createdAt: now.toISOString(),
    });
  });

  it('keeps the date between visited and lived, so the stamp keeps its date', () => {
    const visited: CountryMark = { countryCode: 'TR', status: 'visited', createdAt: earlier };
    expect(nextMark(visited, 'TR', 'lived', now).createdAt).toBe(earlier);
  });

  it('starts a new date when moving from the wishlist to visited', () => {
    const wish: CountryMark = { countryCode: 'JP', status: 'wishlist', createdAt: earlier };
    expect(nextMark(wish, 'JP', 'visited', now).createdAt).toBe(now.toISOString());
  });

  it('starts a new date when moving from visited back to the wishlist', () => {
    const visited: CountryMark = { countryCode: 'JP', status: 'visited', createdAt: earlier };
    expect(nextMark(visited, 'JP', 'wishlist', now).createdAt).toBe(now.toISOString());
  });

  it('keeps the first-visit year and note', () => {
    const visited: CountryMark = {
      countryCode: 'IT',
      status: 'visited',
      createdAt: earlier,
      firstVisitYear: 2015,
      note: 'Roma',
    };
    expect(nextMark(visited, 'IT', 'lived', now)).toEqual({ ...visited, status: 'lived' });
  });
});
