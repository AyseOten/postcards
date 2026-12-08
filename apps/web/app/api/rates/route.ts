import { ECB_DAILY_URL, parseEcbRates } from '../../../lib/ecb';

/**
 * Exchange rates for trip spending (Phase 3 spec §5.6): the ECB's daily reference rates,
 * fetched on the server and cached for 12 hours. The browser saves the answer, so totals keep
 * working offline. The request carries nothing about the user.
 */
export const revalidate = 43200;

export async function GET() {
  try {
    const response = await fetch(ECB_DAILY_URL, { next: { revalidate } });
    if (!response.ok) return Response.json({ error: 'unavailable' }, { status: 502 });
    const rates = parseEcbRates(await response.text());
    if (!rates) return Response.json({ error: 'unreadable' }, { status: 502 });
    return Response.json(rates, {
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=43200' },
    });
  } catch {
    return Response.json({ error: 'unavailable' }, { status: 502 });
  }
}
