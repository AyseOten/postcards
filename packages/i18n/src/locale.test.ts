import { LOCALE_NAMES, getDirection, matchLocale } from './locale';
import { LOCALES } from './locales';

describe('matchLocale (SPEC.md §5.14)', () => {
  it.each([
    ['en-GB,en;q=0.9,tr;q=0.8', 'en'],
    ['tr-TR,tr;q=0.9,en;q=0.8', 'tr'],
    ['de-DE,de;q=0.9,en;q=0.7', 'en'],
    ['fr;q=0.5,tr;q=0.9,en;q=0.8', 'tr'],
    ['EN-us', 'en'],
    ['de, fr', 'tr'],
    ['en;q=0', 'tr'],
    ['', 'tr'],
  ])('%s → %s', (header, expected) => {
    expect(matchLocale(header)).toBe(expected);
  });

  it('falls back to Turkish without a header', () => {
    expect(matchLocale(null)).toBe('tr');
    expect(matchLocale(undefined)).toBe('tr');
  });
});

describe('getDirection', () => {
  it('is ltr for the supported locales', () => {
    for (const locale of LOCALES) expect(getDirection(locale)).toBe('ltr');
  });

  it('is rtl for Arabic, Hebrew, Persian and Urdu, with or without a region', () => {
    for (const tag of ['ar', 'ar-EG', 'he', 'fa-IR', 'ur']) expect(getDirection(tag)).toBe('rtl');
  });
});

describe('LOCALE_NAMES', () => {
  it('names every locale in its own language', () => {
    expect(LOCALE_NAMES).toEqual({ tr: 'Türkçe', en: 'English' });
  });
});
