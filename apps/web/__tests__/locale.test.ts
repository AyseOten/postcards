import { localeFromPath, resolveLocale, switchLocalePath } from '../lib/locale';

describe('language routing (ADR 0016)', () => {
  it('reads the locale from the first path segment', () => {
    expect(localeFromPath('/en/passport')).toBe('en');
    expect(localeFromPath('/tr')).toBe('tr');
    expect(localeFromPath('/')).toBeUndefined();
    expect(localeFromPath('/de/passport')).toBeUndefined();
  });

  it('prefers the stored language, then the browser languages', () => {
    expect(resolveLocale('en', 'tr-TR,tr;q=0.9')).toBe('en');
    expect(resolveLocale(undefined, 'en-US,en;q=0.9')).toBe('en');
    expect(resolveLocale('xx', 'de-DE')).toBe('tr');
  });

  it('builds the same page in another language', () => {
    expect(switchLocalePath('/tr/passport', 'en')).toBe('/en/passport');
    expect(switchLocalePath('/tr', 'en')).toBe('/en');
    expect(switchLocalePath('/', 'tr')).toBe('/tr');
  });
});
