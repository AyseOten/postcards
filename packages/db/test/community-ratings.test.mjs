import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { as, freshDatabase, signUp } from './supabase.mjs';

/** Community ratings (Phase 2 spec §6, ADR 0037): rules of public.community_ratings. */

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const OLD = "now() - interval '30 days'";

let db;
let next;

beforeEach(async () => {
  db = await freshDatabase();
  next = 1;
});

/**
 * A rater: an account `ageDays` old that marks `country` (status) and rates it. Written as the
 * service role, as test setup; the function itself is called as anon or a user below.
 */
async function rater(
  scores,
  { country = 'JP', status = 'visited', ageDays = 30, updatedAt = OLD, deleted = false } = {},
) {
  const user = await signUp(db, id(next++));
  await db.query(
    `update public.profiles set created_at = now() - make_interval(days => $2) where id = $1`,
    [user, ageDays],
  );
  await db.query(
    `insert into public.country_marks (user_id, country_code, status) values ($1, $2, $3)`,
    [user, country, status],
  );
  await db.query(
    `insert into public.ratings (user_id, country_code, scores, updated_at, deleted_at)
     values ($1, $2, $3, ${updatedAt}, ${deleted ? 'now()' : 'null'})`,
    [user, country, JSON.stringify(scores)],
  );
  return user;
}

async function raters(count, scores, options) {
  for (let i = 0; i < count; i++) await rater(scores, options);
}

const community = (who, country = 'JP') =>
  as(
    db,
    who,
    async (tx) => (await tx.query('select * from public.community_ratings($1)', [country])).rows,
  );

const toPlain = (rows) =>
  rows.map((r) => ({ category: r.category, average: Number(r.average), raters: r.raters }));

describe('community ratings (Phase 2 spec §6)', () => {
  it('shows nothing below 20 raters, and the average from 20 on', async () => {
    await raters(19, { food: 4 });
    assert.deepEqual(await community('anon'), []);
    await rater({ food: 5 });
    assert.deepEqual(toPlain(await community('anon')), [
      { category: 'food', average: 4, raters: 20 },
    ]);
  });

  it('is open to guests and signed-in users, and returns only category, average and count', async () => {
    await raters(20, { food: 4 });
    const user = await signUp(db, id(999));
    const rows = await community(user);
    assert.deepEqual(Object.keys(rows[0]).sort(), ['average', 'category', 'raters']);
  });

  it('drops the top and bottom 10% (trimmed mean)', async () => {
    // 20 raters: two 1s and two 5s are trimmed away, sixteen 4s stay.
    await raters(2, { culture: 1 });
    await raters(16, { culture: 4 });
    await raters(2, { culture: 5 });
    assert.deepEqual(toPlain(await community('anon')), [
      { category: 'culture', average: 4, raters: 20 },
    ]);
  });

  it('counts each category on its own', async () => {
    await raters(20, { food: 5 });
    await raters(5, { nature: 3 });
    assert.deepEqual(
      toPlain(await community('anon')).map((r) => r.category),
      ['food'],
    );
  });

  it('leaves out accounts younger than 7 days', async () => {
    await raters(19, { food: 4 });
    await rater({ food: 4 }, { ageDays: 3 });
    assert.deepEqual(await community('anon'), []);
  });

  it('counts only people who marked the country visited or lived now', async () => {
    await raters(19, { food: 4 });
    await rater({ food: 4 }, { status: 'wishlist' });
    assert.deepEqual(await community('anon'), []);
    await rater({ food: 4 }, { status: 'lived' });
    assert.equal((await community('anon'))[0].raters, 20);
  });

  it('ignores deleted ratings and other countries', async () => {
    await raters(19, { food: 4 });
    await rater({ food: 4 }, { deleted: true });
    await rater({ food: 4 }, { country: 'FR' });
    assert.deepEqual(await community('anon'), []);
  });

  it('leaves out an account that gives one score to everything', async () => {
    await raters(19, { food: 4 });
    const same = await rater({ food: 1, nature: 1, culture: 1 });
    await db.query(
      `insert into public.country_marks (user_id, country_code, status) values ($1, 'FR', 'visited')`,
      [same],
    );
    await db.query(
      `insert into public.ratings (user_id, country_code, scores, updated_at)
       values ($1, 'FR', '{"food": 1, "nature": 1}', ${OLD})`,
      [same],
    );
    assert.deepEqual(await community('anon'), []);
  });

  it('leaves out an account that rated 15 countries within 10 minutes', async () => {
    await raters(19, { food: 4 });
    const fast = await rater({ food: 2, nature: 3 }, { updatedAt: 'now()' });
    const others = [
      'FR',
      'DE',
      'IT',
      'ES',
      'PT',
      'GR',
      'NL',
      'BE',
      'AT',
      'CH',
      'SE',
      'NO',
      'DK',
      'FI',
    ];
    for (const [i, code] of others.entries()) {
      await db.query(
        `insert into public.ratings (user_id, country_code, scores, updated_at)
         values ($1, $2, '{"food": 3, "nature": 4}', now() + make_interval(secs => $3))`,
        [fast, code, i * 20],
      );
    }
    assert.deepEqual(await community('anon'), []);
  });

  it('keeps an account whose ratings were spread over time', async () => {
    await raters(19, { food: 4 });
    const slow = await rater({ food: 2, nature: 3 });
    const others = [
      'FR',
      'DE',
      'IT',
      'ES',
      'PT',
      'GR',
      'NL',
      'BE',
      'AT',
      'CH',
      'SE',
      'NO',
      'DK',
      'FI',
    ];
    for (const [i, code] of others.entries()) {
      await db.query(
        `insert into public.ratings (user_id, country_code, scores, updated_at)
         values ($1, $2, '{"food": 3, "nature": 4}', now() - make_interval(days => $3))`,
        [slow, code, i + 1],
      );
    }
    assert.equal((await community('anon'))[0].raters, 20);
  });

  it('never lets anyone read the rows themselves', async () => {
    await raters(20, { food: 4 });
    const user = await signUp(db, id(999));
    const seen = await as(
      db,
      user,
      async (tx) => (await tx.query('select count(*)::int as n from public.ratings')).rows[0].n,
    );
    assert.equal(seen, 0);
  });
});
