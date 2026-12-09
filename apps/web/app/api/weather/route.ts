import { BRAND, parseMetForecast, siteUrl } from '@postcards/core';

/**
 * The weather for a trip (Phase 3.5 spec §5.5): MET Norway's Locationforecast for one place,
 * fetched on the server with the identifying User-Agent MET asks for, cached for an hour per
 * place and trimmed to what the card shows. The request carries a rounded position only, never
 * the trip. MET Norway data is CC BY 4.0: the card credits "Hava: MET Norway".
 */
export const revalidate = 3600;

const MET_URL = 'https://api.met.no/weatherapi/locationforecast/2.0/complete';

/** Two decimals (about 1 km): enough for a forecast, kinder to MET's cache and to privacy. */
const coordinate = (value: string | null, limit: number) => {
  if (value === null || value.trim() === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n) <= limit ? Math.round(n * 100) / 100 : undefined;
};

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const lat = coordinate(params.get('lat'), 90);
  const lon = coordinate(params.get('lon'), 180);
  if (lat === undefined || lon === undefined) {
    return Response.json({ error: 'lat and lon are required' }, { status: 400 });
  }
  try {
    const response = await fetch(`${MET_URL}?lat=${lat}&lon=${lon}`, {
      headers: { 'User-Agent': `${BRAND.name}/1.0 ${siteUrl()}` },
      next: { revalidate },
    });
    if (!response.ok) return Response.json({ error: 'unavailable' }, { status: 502 });
    const steps = parseMetForecast(await response.json());
    return Response.json(
      { lat, lon, steps },
      { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=3600' } },
    );
  } catch {
    return Response.json({ error: 'unavailable' }, { status: 502 });
  }
}
