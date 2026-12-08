# @postcards/db

Access tests for the Supabase schema in `supabase/migrations` (Phase 4 spec §5.1, ADR 0028).

- The tests run every migration in [PGlite](https://pglite.dev), a Postgres compiled to WebAssembly, so they need no Docker locally or in CI.
- `test/supabase.mjs` recreates the parts of Supabase the migrations rely on:
  - the `anon`, `authenticated` and `service_role` roles;
  - `auth.users` and `auth.uid()`;
  - the default grants on `public`.
- **Every table in `public` must have RLS enabled and appear in `COVERED_TABLES`; a test fails otherwise.**

```sh
pnpm --filter @postcards/db test
```
