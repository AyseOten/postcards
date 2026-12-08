import { mergeRates, type Rates } from '@postcards/core';
import { ECB_DAILY_URL, parseEcbRates } from '../../../lib/ecb';
import { FALLBACK_RATES_URLS, parseFallbackRates } from '../../../lib/fallback-rates';

/**
 * Exchange rates for trip spending (Phase 3 spec §5.6): the ECB's daily reference rates, with
 * the currencies the ECB lacks filled from a second free source (2026-12-08), fetched on the
 * server and cached for 12 hours. The browser saves the answer, so totals keep working offline.
 * The request carries nothing about the user.
 */
export const revalidate = 43200;

async function ecb(): Promise<Rates | undefined> {
  try {
    const response = await fetch(ECB_DAILY_URL, { next: { revalidate } });
    return response.ok ? parseEcbRates(await response.text()) : undefined;
  } catch {
    return undefined;
  }
}

async function fallback(): Promise<Rates | undefined> {
  for (const url of FALLBACK_RATES_URLS) {
    try {
      const response = await fetch(url, { next: { revalidate } });
      const rates = response.ok ? parseFallbackRates(await response.json()) : undefined;
      if (rates) return rates;
    } catch {
      // Try the mirror.
    }
  }
  return undefined;
}

export async function GET() {
  const [primary, extra] = await Promise.all([ecb(), fallback()]);
  const rates = mergeRates(primary, extra);
  if (!rates) return Response.json({ error: 'unavailable' }, { status: 502 });
  return Response.json(rates, {
    headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=43200' },
  });
}
