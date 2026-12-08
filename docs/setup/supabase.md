# Setting up Supabase (Phase 4 spec §5.1)

These steps are done by the product owner in their own Supabase account. Keys never go into chat, issues or commits: only into Vercel's environment variables and a local `.env.local` (which git ignores).

## 1. Create the project
1. Sign in at [supabase.com](https://supabase.com) and turn on two-factor authentication (Account → Security), as ARCHITECTURE §13 requires.
2. **New project:**
   - name: `postcards`;
   - region: **Central EU (Frankfurt)**, as decided in Phase 4 spec §7;
   - plan: Free.
3. Choose a strong database password and keep it in your password manager. The app never needs it.

## 2. Apply the schema
Pick one of these:
- **Dashboard:** open *SQL Editor → New query*, paste the content of each file in `supabase/migrations/` in name order, and run it.
- **CLI, from the repo:** run each command yourself in the terminal, or with `!` in Claude Code, so the login happens in your browser:
  ```sh
  npx supabase login
  npx supabase link --project-ref <project-ref>
  npx supabase db push
  ```
  The project ref is the part of the project URL after `/project/`.

**Check:** *Table Editor* lists the seven tables, each marked "RLS enabled".

## 3. Keys for the app
In *Project Settings → API*:

| Value | Where it goes | Public? |
| --- | --- | --- |
| Project URL | `NEXT_PUBLIC_SUPABASE_URL` | yes, it is in the app |
| `anon` / publishable key | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes; RLS protects the data |
| `service_role` / secret key | `SUPABASE_SERVICE_ROLE_KEY` | **never**: server only |

- **Vercel:** *Project → Settings → Environment Variables*. Add all three for Production and Preview. Mark the `service_role` key as Sensitive.
- **This computer:** create `apps/web/.env.local` with the same three lines. It is git-ignored; never commit it.

## 4. Sign-in providers (step 5.2)
These come with the sign-in step and will be added here then: Google OAuth client, Apple "Sign in with Apple" service ID and key.
