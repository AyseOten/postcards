# 0028. The Supabase schema: one row per record, tombstones, and access tests in PGlite

Date: 2026-12-08 · Status: accepted · Phase 4 spec §4, §5.1

## Context
Phase 4 adds an optional account (ADR 0026). The device stays the first copy and syncs per record, with the newest `updated_at` winning (Phase 4 spec §5.3). ARCHITECTURE §11 sketched normalised tables for trip stops, flights and list items. The schema needs RLS on every table with access tests (ARCHITECTURE §13). There is no Docker on the development machine.

## Decision
1. **One row per record the app edits as a whole.**
   - A trip's stops, flights and expenses, and a list's items, live in `jsonb` columns of their trip or list, in screen order.
   - The device edits them together, so the sync and its conflict rule work on one record: a trip, a list, a memory, a mark.
   - Checks keep the arrays within the same limits as `packages/core`.
   - Content shown to other people (shared lists, Phase 4 §5.5) is validated again by the server when it is shared, with the shared validators.
2. **Tombstones.** Every synced row has `updated_at` and `deleted_at`. A deletion is synced as a row with `deleted_at`, so "a deletion wins over an older edit" can be decided on any device.
3. **Text ids.** The app's ids are usually UUIDs but may come from a fallback generator, so `id` is `text` (1–64 characters). The key is `(user_id, id)`.
4. **RLS:**
   - `anon` loses every grant on `public`;
   - a signed-in user reads and writes only rows with their own `user_id`;
   - profiles are created by a trigger;
   - clients can update only `locale`; `plan` belongs to the server (ADR 0014).
   - Sharing policies come with the steps that share (§5.5, §5.6), each with its own tests.
5. **Access tests in PGlite** (`@electric-sql/pglite`, Postgres compiled to WebAssembly) in `packages/db`.
   - They run the real migrations after a small stub of Supabase: the roles, `auth.users`, `auth.uid()` from the JWT claims and the default grants.
   - They need no Docker, locally or in CI.
   - Every table in `public` must have RLS and be listed in the tests, or a test fails.
   - The tests were checked by breaking RLS on purpose: a table without RLS and a policy open to all both made them fail.

## Consequences
- ARCHITECTURE §11's separate tables for stops, flights and list items are replaced by these columns. Reports across many users (for example, most-flown routes) would need a view or a later migration.
- The stub must follow Supabase if it changes how `auth.uid()` reads the JWT. The migrations are also applied to the real project, where any mismatch shows at once.
- Migrations are plain SQL in `supabase/migrations/`. They are applied with the Supabase CLI or the dashboard's SQL editor (`docs/setup/supabase.md`) and never edited after they are applied.
