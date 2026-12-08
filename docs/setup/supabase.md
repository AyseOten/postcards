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

## 4. Where sign-in may return (step 5.2)
In *Authentication → URL Configuration*:
- **Site URL:** the production address of the app (the Vercel domain for now).
- **Redirect URLs:** add three, each ending with `/**`:
  - the production address, e.g. `https://<your-domain>/**`;
  - `http://localhost:3000/**`, for running the app on your computer;
  - your Vercel preview addresses, e.g. `https://*-<vercel-team>.vercel.app/**`.

## 5. Google sign-in
1. Open [Google Cloud Console](https://console.cloud.google.com) and create a project named `postcards`.
2. *APIs & Services → OAuth consent screen*:
   - user type: External;
   - app name, support email and developer email;
   - scopes: `email`, `profile`, `openid`;
   - publish it when the beta starts. Until then, add yourself and the testers as test users.
3. *Credentials → Create credentials → OAuth client ID*:
   - type: **Web application**;
   - authorized JavaScript origins: your production address and `http://localhost:3000`;
   - authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
4. Copy the **Client ID** and **Client secret** into Supabase: *Authentication → Sign In / Providers → Google*. Turn it on and save. They go only there, not into the repo or chat.

## 6. Apple sign-in
These steps need your paid Apple Developer membership.

1. At [developer.apple.com](https://developer.apple.com) → *Certificates, Identifiers & Profiles → Identifiers*:
   1. **App ID:** e.g. `com.<you>.postcards`, with the *Sign in with Apple* capability.
   2. **Services ID:** e.g. `com.<you>.postcards.web`. This is the "client ID" for the web.
      - Turn on *Sign in with Apple* and configure it.
      - Primary App ID: the one above.
      - Domain: `<project-ref>.supabase.co`.
      - Return URL: `https://<project-ref>.supabase.co/auth/v1/callback`.
2. *Keys*:
   - create a key with *Sign in with Apple*, linked to the App ID;
   - download the `.p8` file. **It can be downloaded only once**, so keep it in your password manager;
   - note the **Key ID** and your **Team ID** (top right of the developer site).
3. In Supabase, *Authentication → Sign In / Providers → Apple*: turn it on and enter the Services ID as the client ID.
   - For the secret, use the generator on Supabase's "Login with Apple" guide page with the `.p8` file, Key ID, Team ID and Services ID. Generate it in your browser; do not paste the `.p8` anywhere else.
4. **The Apple secret expires after 6 months.** Put a reminder in your calendar to make a new one.

## 7. Check
1. Open the app (Vercel preview or production) → *Pasaport*. The "Hesap" card appears.
2. Try "Google ile devam et" and "Apple ile devam et". After signing in you come back to the passport, signed in.
3. In Supabase, *Authentication → Users* shows the account, and *Table Editor → profiles* has a row for it with plan `free`.
