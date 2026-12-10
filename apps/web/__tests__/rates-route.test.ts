/** @jest-environment node */
import { GET as homeCurrency } from '../app/api/home-currency/route';
import { GET as rates } from '../app/api/rates/route';
import { parseFallbackRates } from '../lib/fallback-rates';

const ecbXml = `<Cube><Cube time='2026-12-08'><Cube currency='TRY' rate='36.4'/><Cube currency='USD' rate='1.08'/></Cube></Cube>`;
const extraJson = {
  date: '2026-12-08',
  eur: { try: 99, mvr: 16.7, usd: 2, btc: 0.00001, '1inch': 5 },
};

function mockFetch(ecbOk: boolean, extraOk: boolean) {
  global.fetch = jest.fn(async (url: string | URL | Request) => {
    const href = String(url);
    if (href.includes('ecb.europa.eu'))
      return ecbOk ? new Response(ecbXml) : new Response('', { status: 500 });
    return extraOk ? Response.json(extraJson) : new Response('', { status: 500 });
  }) as typeof fetch;
}

describe('exchange rates with a second source (2026-12-08)', () => {
  const original = global.fetch;
  afterEach(() => {
    global.fetch = original;
  });

  it('reads the second source: three-letter codes in capitals, crypto and junk skipped', () => {
    expect(parseFallbackRates(extraJson)).toEqual({
      date: '2026-12-08',
      perEuro: { TRY: 99, MVR: 16.7, USD: 2, BTC: 0.00001 },
    });
    expect(parseFallbackRates({ date: 'yesterday', eur: {} })).toBeUndefined();
    expect(parseFallbackRates(null)).toBeUndefined();
  });

  it('keeps the ECB rates and fills the gaps, so MVR converts', async () => {
    mockFetch(true, true);
    const body = await (await rates()).json();
    expect(body.perEuro).toMatchObject({ TRY: 36.4, USD: 1.08, MVR: 16.7 });
  });

  it('still answers when only one source does', async () => {
    mockFetch(false, true);
    expect((await (await rates()).json()).perEuro.MVR).toBe(16.7);
    mockFetch(true, false);
    expect((await (await rates()).json()).perEuro).toEqual({ TRY: 36.4, USD: 1.08 });
    mockFetch(false, false);
    expect((await rates()).status).toBe(502);
  });
});

describe('a first guess at the home currency (2026-12-08)', () => {
  const ask = (country?: string) =>
    homeCurrency(
      new Request('https://example.test/api/home-currency', {
        headers: country ? { 'x-vercel-ip-country': country } : {},
      }),
    );

  it('names the currency and the country of the visitor, privately', async () => {
    const response = ask('DE');
    expect(await response.json()).toEqual({ currency: 'EUR', country: 'DE' });
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await ask('tr').json()).toEqual({ currency: 'TRY', country: 'TR' });
  });

  it('says nothing without a country', async () => {
    expect(await ask().json()).toEqual({});
    expect(await ask('ZZZ').json()).toEqual({});
  });
});
