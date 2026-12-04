import { DEFAULT_LOCALE, format, getMessages, isLocale, LOCALES } from './index';

function keyPaths(value: object, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === 'object' && child !== null
      ? keyPaths(child, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

describe('messages', () => {
  const trKeys = keyPaths(getMessages('tr')).sort();

  it.each(LOCALES)('%s has exactly the Turkish keys', (locale) => {
    expect(keyPaths(getMessages(locale)).sort()).toEqual(trKeys);
  });

  it.each(LOCALES)('%s has no empty strings', (locale) => {
    const flat = JSON.stringify(getMessages(locale));
    expect(flat).not.toContain('""');
  });
});

describe('getMessages', () => {
  it('defaults to Turkish', () => {
    expect(DEFAULT_LOCALE).toBe('tr');
    expect(getMessages()).toBe(getMessages('tr'));
  });
});

describe('isLocale', () => {
  it.each(LOCALES)('accepts %s', (locale) => {
    expect(isLocale(locale)).toBe(true);
  });

  it.each(['de', 'TR', '', null])('rejects %p', (value) => {
    expect(isLocale(value)).toBe(false);
  });
});

describe('format', () => {
  it('fills placeholders', () => {
    expect(format('{place}, {status}', { place: 'Japonya', status: 'Gittim' })).toBe(
      'Japonya, Gittim',
    );
  });

  it('accepts numbers', () => {
    expect(format('{count} ülke', { count: 3 })).toBe('3 ülke');
  });

  it('leaves unknown placeholders visible', () => {
    expect(format('{place} · {owner}', { place: 'Grönland' })).toBe('Grönland · {owner}');
  });

  it('uses the same placeholders in every language', () => {
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    const tr = getMessages('tr').map;
    const en = getMessages('en').map;
    for (const key of Object.keys(tr) as (keyof typeof tr)[]) {
      expect(placeholders(en[key])).toEqual(placeholders(tr[key]));
    }
  });
});
