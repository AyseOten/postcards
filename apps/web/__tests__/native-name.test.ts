import { nativeCountryName } from '../lib/native-name';

describe('native country names on stamps', () => {
  it('names a country in its own main language', () => {
    expect(nativeCountryName('IT')).toEqual({ name: 'ITALIA', lang: 'it' });
    expect(nativeCountryName('TR')).toEqual({ name: 'TÜRKİYE', lang: 'tr' });
    expect(nativeCountryName('JP')?.name).toBe('日本');
    expect(nativeCountryName('GR')?.lang).toBe('el');
  });

  it('gives nothing for an unknown code', () => {
    expect(nativeCountryName('XX')).toBeUndefined();
  });
});
