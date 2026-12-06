import type { TravelList } from './index';
import {
  base64url,
  fromBase64url,
  LIST_LINK_MAX_LENGTH,
  listShareQuery,
  parseListShare,
  toSharedList,
} from './share';

/** A query string as a plain object (core has no URLSearchParams: it runs everywhere). */
const params = (query: string): Record<string, string> =>
  Object.fromEntries(
    query
      .split('&')
      .filter(Boolean)
      .map((pair) => {
        const [key = '', value = ''] = pair.split('=');
        try {
          return [key, decodeURIComponent(value)];
        } catch {
          return [key, value];
        }
      }),
  );

const buy: TravelList = {
  id: 'l1',
  countryCode: 'JP',
  kind: 'buy',
  items: [
    { id: 'a', name: 'Shiseido güneş kremi', note: "Don Quijote'de daha ucuz", done: true },
    { id: 'b', name: 'Onitsuka Tiger 👟', done: false },
  ],
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-02T00:00:00.000Z',
};
const route: TravelList = {
  id: 'r1',
  countryCode: 'ES',
  kind: 'route',
  title: 'Endülüs',
  items: [
    { id: 'm', name: 'Madrid', days: 2, done: false },
    { id: 'g', name: 'Granada', days: 2, note: 'Elhamra biletini önceden al', done: false },
  ],
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-02T00:00:00.000Z',
};

describe('base64url', () => {
  it.each(['', 'a', 'ab', 'abc', 'Ayşe 🇹🇷 güneş', '日本'])('round-trips %p', (text) => {
    expect(fromBase64url(base64url(text))).toBe(text);
  });

  it('uses only URL-safe characters', () => {
    expect(base64url('??>>~~ÿÿ')).toMatch(/^[A-Za-z0-9_-]*$/);
  });

  it('rejects characters outside the alphabet', () => {
    expect(() => fromBase64url('ab+/')).toThrow();
  });
});

describe('list links (Phase 2 spec §5.4)', () => {
  it('round-trips a list with its nickname, names and notes', () => {
    const shared = toSharedList(' Ayşe ', buy);
    expect(parseListShare(params(listShareQuery(shared)))).toEqual({
      ok: true,
      list: {
        nickname: 'Ayşe',
        countryCode: 'JP',
        kind: 'buy',
        items: [
          { name: 'Shiseido güneş kremi', note: "Don Quijote'de daha ucuz" },
          { name: 'Onitsuka Tiger 👟' },
        ],
      },
    });
  });

  it('round-trips a route with its title and days', () => {
    const result = parseListShare(params(listShareQuery(toSharedList('', route))));
    expect(result).toEqual({
      ok: true,
      list: {
        nickname: '',
        countryCode: 'ES',
        kind: 'route',
        title: 'Endülüs',
        items: [
          { name: 'Madrid', days: 2 },
          { name: 'Granada', note: 'Elhamra biletini önceden al', days: 2 },
        ],
      },
    });
  });

  it('never carries done ticks, ids or dates', () => {
    const query = listShareQuery(toSharedList('Ayşe', buy));
    const payload = fromBase64url(params(query).d ?? '');
    for (const secret of ['done', 'true', 'l1', '2026', 'createdAt', 'updatedAt', '"id"']) {
      expect(payload).not.toContain(secret);
    }
  });

  it('keeps a typical list well under the length limit', () => {
    expect(listShareQuery(toSharedList('Ayşe', buy)).length).toBeLessThan(LIST_LINK_MAX_LENGTH);
  });

  it.each([
    ['no version', 'd=abc'],
    ['a bad version', 'v=x&d=abc'],
    ['no data', 'v=1'],
    ['broken base64', 'v=1&d=%%%'],
    ['not JSON', `v=1&d=${base64url('hello')}`],
    ['an unknown country', `v=1&d=${base64url('{"c":"ZZ","k":"buy","i":[["x"]]}')}`],
    ['an unknown kind', `v=1&d=${base64url('{"c":"JP","k":"do","i":[["x"]]}')}`],
    ['a route without a title', `v=1&d=${base64url('{"c":"ES","k":"route","i":[["x"]]}')}`],
    ['no valid items', `v=1&d=${base64url('{"c":"JP","k":"buy","i":[[""],[3]]}')}`],
  ])('treats a link with %s as broken', (_, query) => {
    expect(parseListShare(params(query))).toEqual({ ok: false });
  });

  it('drops invalid items and days outside routes, and cuts to the limit', () => {
    const items = [['ok'], [''], ['x'.repeat(81)], ['with days', '', 3], ...Array(60).fill(['m'])];
    const result = parseListShare(
      params(`v=1&d=${base64url(JSON.stringify({ c: 'jp', k: 'eat', i: items }))}`),
    );
    expect(result.ok && result.list.countryCode).toBe('JP');
    expect(result.ok && result.list.items.slice(0, 2)).toEqual([
      { name: 'ok' },
      { name: 'with days' },
    ]);
    expect(result.ok && result.list.items).toHaveLength(50);
  });

  it('reads a newer version for the fields it knows', () => {
    const query = listShareQuery(toSharedList('', buy)).replace('v=1', 'v=2');
    expect(parseListShare(params(query)).ok).toBe(true);
  });
});
