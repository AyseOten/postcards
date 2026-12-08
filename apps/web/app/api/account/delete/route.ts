import { createClient } from '@supabase/supabase-js';

/**
 * "Hesabımı sil" (Phase 4 spec §5.2, §7: immediately). The caller proves who they are with their
 * session's access token; the server, with the service key that never leaves it, removes the
 * account, and every row goes with it (on delete cascade, ADR 0028). Nothing about the request is
 * logged. Photos in R2 join this step when they exist (§5.4).
 */
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return Response.json({ error: 'unavailable' }, { status: 503 });

  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return Response.json({ error: 'unauthorized' }, { status: 401 });

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return Response.json({ error: 'unauthorized' }, { status: 401 });

  const removed = await admin.auth.admin.deleteUser(data.user.id);
  if (removed.error) return Response.json({ error: 'failed' }, { status: 500 });
  return new Response(null, { status: 204 });
}
