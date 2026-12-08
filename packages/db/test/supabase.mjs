import { readdir, readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const MIGRATIONS = new URL('../../../supabase/migrations/', import.meta.url);

/**
 * The parts of Supabase the migrations rely on: the API roles, auth.users, auth.uid() (as
 * Supabase defines it, from the request's JWT claims) and the default grants on public, which make
 * RLS the only guard, as in a real project.
 */
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claims', true)::json ->> 'sub', '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

/** A fresh database with every migration applied, in file-name order. */
export async function freshDatabase() {
  const db = new PGlite();
  await db.exec(SUPABASE_STUB);
  const files = (await readdir(MIGRATIONS)).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) await db.exec(await readFile(new URL(file, MIGRATIONS), 'utf8'));
  return db;
}

/** Creates a signed-up user (the trigger makes their profile) and returns their id. */
export async function signUp(db, id) {
  await db.query('insert into auth.users (id) values ($1)', [id]);
  return id;
}

/**
 * Runs `fn` as an API client: role "anon", "authenticated" (with the user's id as the JWT
 * subject) or "service_role", inside a transaction that is always rolled back unless `keep`.
 */
export async function as(db, who, fn, { keep = false } = {}) {
  const role = who === 'anon' || who === 'service_role' ? who : 'authenticated';
  const claims = role === 'authenticated' ? JSON.stringify({ sub: who, role }) : '{}';
  let result;
  await db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [claims]);
    await tx.exec(`set local role ${role}`);
    result = await fn(tx);
    if (!keep) await tx.rollback();
  });
  return result;
}
