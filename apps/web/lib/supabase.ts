import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null | undefined;

/**
 * The browser's Supabase client (Phase 4 spec §5.2), or null when the app runs without a backend:
 * on the server, or in a build without the public keys (guest-only, ADR 0026). Only the public URL
 * and anon key are used here; RLS protects the data (ADR 0028). The service key never reaches the
 * browser. Components never call this: repositories do (CLAUDE.md).
 */
export function browserSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  // Written out in full so Next.js inlines them at build time.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client =
    typeof window !== 'undefined' && url && key
      ? createClient(url, key, {
          auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true },
        })
      : null;
  return client;
}
