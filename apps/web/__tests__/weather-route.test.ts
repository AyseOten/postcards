/** @jest-environment node */
import { GET } from '../app/api/weather/route';

const met = {
  properties: {
    timeseries: [
      {
        time: '2026-12-21T00:00:00Z',
        data: {
          instant: { details: { air_temperature: 8.6 } },
          next_6_hours: {
            summary: { symbol_code: 'lightrain' },
            details: { probability_of_precipitation: 64 },
          },
        },
      },
    ],
  },
};

describe('/api/weather (Phase 3.5 spec §5.5)', () => {
  const original = global.fetch;
  afterEach(() => {
    global.fetch = original;
  });

  it('asks MET Norway for a rounded place, with an identifying User-Agent, and trims the answer', async () => {
    const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>(async () =>
      Response.json(met),
    );
    global.fetch = fetchMock as unknown as typeof fetch;
    const response = await GET(new Request('http://x/api/weather?lat=35.76123&lon=140.38611'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      lat: 35.76,
      lon: 140.39,
      steps: [{ time: '2026-12-21T00:00:00Z', temp: 8.6, symbol: 'lightrain', rain: 64 }],
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      'https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=35.76&lon=140.39',
    );
    expect((init.headers as Record<string, string>)['User-Agent']).toMatch(
      /^Postcards\/1\.0 https:\/\//,
    );
  });

  it('refuses a missing or impossible place without asking MET', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    expect((await GET(new Request('http://x/api/weather?lat=91&lon=10'))).status).toBe(400);
    expect((await GET(new Request('http://x/api/weather?lat=&lon=10'))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('says so when MET Norway does not answer', async () => {
    global.fetch = jest.fn(
      async () => new Response('', { status: 503 }),
    ) as unknown as typeof fetch;
    expect((await GET(new Request('http://x/api/weather?lat=1&lon=2'))).status).toBe(502);
  });
});
