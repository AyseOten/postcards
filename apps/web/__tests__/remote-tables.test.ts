import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseTables } from '../lib/remote-tables';

/** A Supabase query chain that records what was asked and answers one page. */
function fakeClient(rows: unknown[]) {
  const calls: unknown[][] = [];
  const chain = {
    select: (...a: unknown[]) => (calls.push(['select', ...a]), chain),
    gt: (...a: unknown[]) => (calls.push(['gt', ...a]), chain),
    order: (...a: unknown[]) => (calls.push(['order', ...a]), chain),
    range: async (...a: unknown[]) => (calls.push(['range', ...a]), { data: rows, error: null }),
  };
  const client = { from: (table: string) => (calls.push(['from', table]), chain) };
  return { client: client as unknown as SupabaseClient, calls };
}

describe('supabaseTables.pullSince (ADR 0034)', () => {
  it('asks for the rows written after the cursor, oldest first', async () => {
    const { client, calls } = fakeClient([{ id: 't1', synced_at: '2026-12-10T10:00:00Z' }]);
    const rows = await supabaseTables(client).pullSince?.('trips', '2026-12-10T09:00:00Z');
    expect(rows).toEqual([{ id: 't1', synced_at: '2026-12-10T10:00:00Z' }]);
    expect(calls).toEqual([
      ['from', 'trips'],
      ['select', '*'],
      ['gt', 'synced_at', '2026-12-10T09:00:00Z'],
      ['order', 'synced_at', { ascending: true }],
      ['range', 0, 999],
    ]);
  });

  it('asks for everything on the first sync', async () => {
    const { client, calls } = fakeClient([]);
    await supabaseTables(client).pullSince?.('trips', undefined);
    expect(calls.some(([name]) => name === 'gt')).toBe(false);
  });
});
