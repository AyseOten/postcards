import { createClient } from '@supabase/supabase-js';
import { checkCommunityScores, isMarkable } from '@postcards/core';

/**
 * Everyone's averages for one country (Phase 2 spec §6, ADR 0037), for the web and the phone.
 * The database function applies every rule and returns only category, average and count; this
 * route calls it with the public anon key and lets the CDN keep the answer for an hour. The
 * request carries nothing about the user.
 */
export const revalidate = 3600;

export async function GET(request: Request) {
  const country = new URL(request.url).searchParams.get('country')?.toUpperCase() ?? '';
  if (!/^[A-Z]{2}$/.test(country) || !isMarkable(country)) {
    return Response.json({ error: 'country is required' }, { status: 400 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // A build without a backend (guest-only, ADR 0026) has no community ratings.
  if (!url || !key) return Response.json([], { headers: { 'Cache-Control': 'no-store' } });
  try {
    const client = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await client.rpc('community_ratings', { p_country: country });
    if (error) return Response.json({ error: 'unavailable' }, { status: 502 });
    return Response.json(checkCommunityScores(data), {
      headers: { 'Cache-Control': 'public, max-age=600, s-maxage=3600' },
    });
  } catch {
    return Response.json({ error: 'unavailable' }, { status: 502 });
  }
}
