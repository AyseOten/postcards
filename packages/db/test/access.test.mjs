import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { as, freshDatabase, signUp } from './supabase.mjs';

const ALICE = '00000000-0000-4000-8000-00000000000a';
const BOB = '00000000-0000-4000-8000-00000000000b';

/** Every table in public, with a valid row for a user. Adding a table without tests fails below. */
const COVERED_TABLES = {
  country_marks: (u) => ({
    user_id: u,
    country_code: 'JP',
    status: 'visited',
    first_visit_year: 2019,
  }),
  ratings: (u) => ({ user_id: u, country_code: 'JP', scores: { food: 5 } }),
  travel_lists: (u) => ({ user_id: u, id: 'l1', country_code: 'JP', kind: 'buy', items: [] }),
  memories: (u) => ({ user_id: u, id: 'm1', country_code: 'JP', date: '2019-04', text: 'Kyoto' }),
  trips: (u) => ({
    user_id: u,
    id: 't1',
    title: 'Japonya',
    start_date: '2027-04-01',
    end_date: '2027-04-10',
  }),
  preferences: (u) => ({ user_id: u, data: { theme: 'dark' } }),
};

const asParam = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? JSON.stringify(value)
    : Array.isArray(value)
      ? JSON.stringify(value)
      : value;

async function insert(tx, table, row) {
  const cols = Object.keys(row);
  await tx.query(
    `insert into public.${table} (${cols.join(', ')}) values (${cols.map((_, i) => `$${i + 1}`).join(', ')})`,
    cols.map((c) => asParam(row[c])),
  );
}

const count = async (tx, table) =>
  (await tx.query(`select count(*)::int as n from public.${table}`)).rows[0].n;

let db;
before(async () => {
  db = await freshDatabase();
  await signUp(db, ALICE);
  await signUp(db, BOB);
  // Alice's rows, written as Alice and kept.
  await as(
    db,
    ALICE,
    async (tx) => {
      for (const [table, row] of Object.entries(COVERED_TABLES))
        await insert(tx, table, row(ALICE));
    },
    { keep: true },
  );
});

describe('the schema (Phase 4 spec §5.1)', () => {
  it('has RLS enabled on every table in public, and every table is covered by these tests', async () => {
    const { rows } = await db.query(
      `select c.relname as name, c.relrowsecurity as rls from pg_class c
         join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' order by 1`,
    );
    for (const row of rows) assert.equal(row.rls, true, `RLS is off on ${row.name}`);
    assert.deepEqual(
      rows.map((r) => r.name).sort(),
      [...Object.keys(COVERED_TABLES), 'profiles'].sort(),
    );
  });

  it('gives every new account a free profile', async () => {
    const { rows } = await db.query('select plan from public.profiles where id = $1', [ALICE]);
    assert.deepEqual(rows, [{ plan: 'free' }]);
  });
});

describe('access (Phase 4 spec §5.1, ARCHITECTURE §13)', () => {
  for (const table of Object.keys(COVERED_TABLES)) {
    describe(table, () => {
      it('lets the owner read their own row', async () => {
        assert.equal(await as(db, ALICE, (tx) => count(tx, table)), 1);
      });

      it('shows another user nothing, and they cannot change or remove it', async () => {
        await as(db, BOB, async (tx) => {
          assert.equal(await count(tx, table), 0);
          const updated = await tx.query(`update public.${table} set updated_at = now()`);
          assert.equal(updated.affectedRows, 0);
          const removed = await tx.query(`delete from public.${table}`);
          assert.equal(removed.affectedRows, 0);
        });
        assert.equal(await as(db, ALICE, (tx) => count(tx, table)), 1);
      });

      it('refuses a row written for someone else', async () => {
        await assert.rejects(
          as(db, BOB, (tx) => insert(tx, table, COVERED_TABLES[table](ALICE))),
          /row-level security|violates/,
        );
      });

      it('gives guests (anon) nothing', async () => {
        await assert.rejects(
          as(db, 'anon', (tx) => count(tx, table)),
          /permission denied/,
        );
      });
    });
  }

  it('lets a user change their locale but never their plan (ADR 0014)', async () => {
    await as(db, ALICE, (tx) => tx.query(`update public.profiles set locale = 'en'`));
    await assert.rejects(
      as(db, ALICE, (tx) => tx.query(`update public.profiles set plan = 'premium'`)),
      /permission denied/,
    );
    await assert.rejects(
      as(db, ALICE, (tx) => tx.query('insert into public.profiles (id) values ($1)', [BOB])),
      /permission denied/,
    );
    // Only the server can.
    await as(db, 'service_role', (tx) =>
      tx.query(`update public.profiles set plan = 'premium' where id = $1`, [ALICE]),
    );
  });

  it('shows a user only their own profile', async () => {
    const { rows } = await as(db, BOB, (tx) => tx.query('select id from public.profiles'));
    assert.deepEqual(rows, [{ id: BOB }]);
  });
});

describe('checks mirror the validators in packages/core', () => {
  const rejects = (table, row) =>
    assert.rejects(
      as(db, ALICE, (tx) => insert(tx, table, { ...COVERED_TABLES[table](ALICE), ...row })),
      /check constraint/,
    );

  it('refuses bad codes, statuses and years', async () => {
    await rejects('country_marks', { country_code: 'jp' });
    await rejects('country_marks', { country_code: 'TR', status: 'been' });
    await rejects('country_marks', { country_code: 'TR', first_visit_year: 1850 });
  });

  it('refuses a trip that ends before it starts, and too many stops', async () => {
    await rejects('trips', { id: 't2', start_date: '2027-04-10', end_date: '2027-04-01' });
    await rejects('trips', {
      id: 't3',
      stops: Array.from({ length: 31 }, (_, i) => ({ id: `${i}` })),
    });
  });

  it('refuses an empty memory, a bad date and a list over 50 items', async () => {
    await rejects('memories', { id: 'm2', text: '   ' });
    await rejects('memories', { id: 'm3', date: '2019-13' });
    // The trip a memory is written in (2026-12-10): an id like the app's, never empty or long.
    await rejects('memories', { id: 'm4', trip_id: '' });
    await rejects('memories', { id: 'm5', trip_id: 'x'.repeat(65) });
    await rejects('travel_lists', { id: 'l2', items: Array.from({ length: 51 }, () => ({})) });
  });
});

describe('closing an account (Phase 4 spec §5.2)', () => {
  it('removes every row the user owns', async () => {
    await db.query('delete from auth.users where id = $1', [ALICE]);
    for (const table of [...Object.keys(COVERED_TABLES), 'profiles']) {
      const key = table === 'profiles' ? 'id' : 'user_id';
      const { rows } = await db.query(
        `select count(*)::int as n from public.${table} where ${key} = $1`,
        [ALICE],
      );
      assert.equal(rows[0].n, 0, `${table} still has rows`);
    }
  });
});
