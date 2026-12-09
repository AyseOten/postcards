import { getCountryFacts } from '@postcards/core/facts';

/**
 * A first guess at the home currency (2026-12-08, product owner: "konuma göre"): the currency of
 * the country Vercel infers from the visitor's IP (`x-vercel-ip-country`), no location
 * permission needed. Nothing is stored or logged; the answer is private and never cached. The
 * user's own choice in Ayarlar always wins. The country code also comes back, so visa notes
 * written for Turkish passports show only to visitors in Türkiye (2026-12-09).
 */
export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  const country = request.headers.get('x-vercel-ip-country')?.toUpperCase();
  const currency =
    country && /^[A-Z]{2}$/.test(country) ? getCountryFacts(country).currencies?.[0] : undefined;
  const known = country && /^[A-Z]{2}$/.test(country) ? country : undefined;
  return Response.json(
    { ...(currency ? { currency } : {}), ...(known ? { country: known } : {}) },
    {
      headers: { 'Cache-Control': 'private, no-store' },
    },
  );
}
