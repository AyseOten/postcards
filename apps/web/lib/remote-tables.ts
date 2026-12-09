import type { RemoteRow, RemoteTables, SyncTable } from '@postcards/data';
import type { SupabaseClient } from '@supabase/supabase-js';

/** The key each table is upserted on (supabase/migrations, ADR 0028). */
const CONFLICT: Record<SyncTable, string> = {
  country_marks: 'user_id,country_code',
  ratings: 'user_id,country_code',
  travel_lists: 'user_id,id',
  memories: 'user_id,id',
  trips: 'user_id,id',
};

const PAGE = 1000;

/**
 * The signed-in user's tables through the Supabase client (Phase 4 spec §5.2). RLS returns only
 * their own rows (ADR 0028); errors are thrown so a failed upload is retried later.
 */
export function supabaseTables(client: SupabaseClient): RemoteTables {
  return {
    async pull(table) {
      const rows: RemoteRow[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await client
          .from(table)
          .select('*')
          .order('updated_at', { ascending: true })
          .range(from, from + PAGE - 1);
        if (error) throw new Error(`pull ${table}: ${error.message}`);
        rows.push(...(data ?? []));
        if (!data || data.length < PAGE) return rows;
      }
    },
    async pullSince(table, since) {
      // Rows written after the cursor, by the server's own clock (synced_at, ADR 0034).
      const rows: RemoteRow[] = [];
      for (let from = 0; ; from += PAGE) {
        let query = client.from(table).select('*');
        if (since) query = query.gt('synced_at', since);
        const { data, error } = await query
          .order('synced_at', { ascending: true })
          .range(from, from + PAGE - 1);
        if (error) throw new Error(`pull ${table}: ${error.message}`);
        rows.push(...(data ?? []));
        if (!data || data.length < PAGE) return rows;
      }
    },
    async push(table, rows) {
      if (rows.length === 0) return;
      const { error } = await client.from(table).upsert(rows, { onConflict: CONFLICT[table] });
      if (error) throw new Error(`push ${table}: ${error.message}`);
    },
  };
}
