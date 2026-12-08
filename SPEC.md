# Spec: Postcards Phase 4 – Account & sharing

- **Status:** draft for the product owner (2026-12-08). The open questions are in §7; nothing user-facing is built before they are answered.
- **Earlier phases:**
  - `docs/specs/phase-1-map-and-passport.md`
  - `docs/specs/phase-2-country-pages-and-lists.md`
  - `docs/specs/phase-3-trips.md`
- **Code cites** "Phase 4 spec §…".
- **Read first:** `ARCHITECTURE.md` (§2, §10–§13) and ADR 0013, ADR 0014 and ADR 0026.
  - ADR 0026 makes the account optional: guest mode stays forever and works offline.
  - Phase 4 is web only. The mobile app (Phase 6) reuses the same backend.

## 1. Problem

Everything lives in one browser. A new phone, a cleared browser or a second device means starting again. Friends can compare maps through a link, but cannot follow each other, see each other's lists or comment. Memories have no photos.

## 2. Goal

An **optional** account that:

- keeps the user's data safe and the same on every device;
- lets memories carry photos;
- lets lists be shared by a link that can be revoked;
- adds a small, safe social layer: follow, comment, report and block.

Without an account, nothing changes and nothing is lost.

Success (analytics):

- at least a third of testers with 5+ marks create an account;
- no data is lost when a guest signs in (zero reports in the beta);
- the sign-in flow takes under a minute on a phone.

## 3. Users

- **Guests:** the same travellers as Phases 1–3. Many never want an account; they must not feel pushed.
- **Account holders:** they use two devices, want a backup, want photos on memories or want to share lists with friends.

## 4. Data (Supabase, ARCHITECTURE §11)

- **One Supabase project:**
  - **Postgres:** a table per existing local collection:
    - `country_marks`, `ratings`;
    - `travel_lists` + `list_items`, routes;
    - `postcards` (memories);
    - `trips` + `trip_stops`, `flights`, `expenses`;
    - `preferences`.
  - **Profiles:** `profiles` (with `plan`, written only by the server, ADR 0014).
  - **Social tables:** `follows`, `comments`, `reports`, `blocks` (step §5.6).
- **Migrations:** plain SQL files in `supabase/migrations/`, numbered, reviewed in PRs, never edited after they are applied.
- **Row Level Security on every table:**
  - users read and write only their own rows;
  - shared content follows §6;
  - **access tests:** every table has tests that run the real migrations in Postgres (§5.1).
- **Photos:** in Cloudflare R2 (ADR 0013).
  - Only object keys are stored in Postgres.
  - Upload and read go through short-lived signed URLs from the server.
- **Every row has `updated_at`.** The sync rule in §5.3 uses it.
- **The device keeps a full copy** (ADR 0026). The local keys stay as they are and gain a sync queue.

## 5. Steps and acceptance criteria

Each step is one branch and one PR, in this order.

### 5.1 Supabase project, schema, RLS and access tests

No user-visible change.

- **Accounts:** the product owner creates the Supabase project in the chosen region (§7). Claude writes a step-by-step guide in `docs/setup/supabase.md` and never asks for keys in chat.
- **Keys:** only in environment variables (Vercel and `.env.local`). The `service_role` key is used only on the server.
- **Migrations:** create the tables in §4 with checks that mirror the validators in `packages/core` (lengths, codes, statuses).
- **Access tests:**
  - they run the migrations in PGlite, a Postgres compiled to WebAssembly, so no Docker is needed locally or in CI;
  - they act as `anon` and as two signed-in users;
  - a user can read and write their own rows and never another user's;
  - `anon` can read nothing private;
  - no client can change `profiles.plan`.
- **Done when:** the migrations apply cleanly to an empty database, every table has RLS enabled (a test fails otherwise) and the access tests pass in CI.

### 5.2 Sign-in, the invitation, deletion and export

- **Sign-in:** Google and Apple sign-in through Supabase Auth; no passwords (ARCHITECTURE §13).
- **"Hesap" in the Passport settings:**
  - signed out: "Giriş yap";
  - signed in: the email, "Çıkış yap", "Verilerimi indir" and "Hesabımı sil".
- **Invitation:**
  - a soft card, never a wall, shown once after the 5th marked country and again after the first trip;
  - "Daha sonra" hides it for 30 days.
  - It says plainly what an account adds and that guest mode stays.
- **First sign-in:**
  - the guest data is uploaded once;
  - when the account already has data from another device, both are merged per record: the newer `updated_at` wins, and nothing is deleted;
  - a summary follows: "38 ülke, 4 seyahat ve 12 anı hesabına eklendi".
- **Sign-out:** asks whether to keep a copy on this device (default: keep).
- **Export:** a JSON file with everything the user owns, made on the server.
- **Deletion:**
  - two confirmations;
  - the rows and R2 photos are removed (§7 for when);
  - the local copy is kept or cleared at the user's choice.
  - Apple requires in-app deletion, so it is on the web from the start.
- **Done when:** a guest with marks, trips and memories signs in on a second browser and sees the same data. Deleting the account removes every row; a test checks each table.

### 5.3 Sync and entitlements

- **Repositories:** each repository gets a synced implementation behind the same interface. It writes locally first (the UI stays instant and works offline), then sends the change from a queue. On load and on reconnect it pulls the changes since the last sync.
- **Conflicts:**
  - on the same record, the newer `updated_at` wins (ADR 0026), and the losing version can be restored with "Geri al" for one session;
  - a deletion wins over an older edit.
- **Offline:** changes made offline are queued and shown as "Eşitlenmedi"; they are sent when the connection returns.
- **Entitlements:**
  - a pure function in `packages/core` maps a plan to entitlements (ADR 0014);
  - everyone is on the free plan, and no payment code exists;
  - the server checks quotas.
- **Done when:**
  - two browsers signed in to the same account converge after edits on both, including one made offline;
  - the conflict rule has unit tests in `packages/data`.

### 5.4 Photos on memories

- **Adding:** up to the free quota per memory and in total (ADR 0013, ADR 0014; the numbers live in code).
- **On the device:** the photo is resized (long edge 1600 px), EXIF and location are removed, and a ~400 px preview is made.
- **Upload:** `POST /api/photos/upload-url` returns a short-lived signed URL after checking the user, the quota, the type and the size.
- **Reading:** through `GET /api/photos/[id]`, only for the owner, or for viewers allowed by §6 when the memory is shared.
- **Done when:** a photo uploads from a phone, shows on the memory on another device, carries no EXIF (a test reads it back) and cannot be opened by another user.

### 5.5 Shared lists and community ratings

- **Sharing a list:** creates a server copy with a long random `share_id`.
  - `/l/[shareId]` shows it with a link preview.
  - "Paylaşımı durdur" deletes the `share_id`, and the link stops working at once.
  - The Phase 2 serverless list link keeps working.
- **Community ratings:** a country's average per topic, from account holders who marked it visited or lived. The abuse rules from Phase 2 spec §5.2 apply:
  - one rating per person per topic;
  - shown only after a minimum number of ratings;
  - no free text.
- **Done when:** a list opened by link shows the latest version, a revoked link returns 404, and ratings from guests never count.

### 5.6 Following, comments, report and block; privacy pages

- **Profiles:**
  - a username, chosen only when the user first shares something publicly or follows someone;
  - visibility "Takipçiler" (default) or "Herkese açık".
- **Following:** follow requests need approval for "Takipçiler" profiles.
- **Comments:** on shared lists and shared memories only. Text with a length limit; no links in the first version.
- **Reporting and blocking:**
  - "Bildir" on any profile, list, memory or comment;
  - "Engelle" hides both people from each other everywhere.
- **Privacy pages:** privacy policy, terms and `security.txt` before any public sharing goes live (KVKK, GDPR).
- **Done when:**
  - RLS tests prove a blocked user sees nothing of the blocker;
  - followers see only what is shared with followers;
  - no page shows upcoming trip dates (ARCHITECTURE §13).

## 6. Privacy and security

- **Private by default:** marks, ratings, lists, memories, trips and spending.
- **Sharing is always a choice:** per list or memory, or a profile set to public.
- **Upcoming trip dates** never reach a share link, public page, link preview, profile or comment (ARCHITECTURE §13).
- **Secrets:** only in environment variables. The `service_role` key never reaches the browser, and secret scanning runs in CI.
- **Input and abuse:** every input is checked on the server with the shared validators in `packages/core`, with rate limits on upload, comment and report endpoints.
- **Logs:** no personal data, locations or tokens.
- **Security review:** a checklist in `docs/security.md` before the beta.

## 7. Open questions for the product owner

1. **Data region:** Supabase's EU region (Frankfurt) is proposed. It is closest to Türkiye, and GDPR applies there. Storing data outside Türkiye has KVKK consequences (consent or standard contract) that the privacy policy must cover. Is the EU region fine?
2. **Sign-in methods:** Google and Apple only, as ARCHITECTURE §13 says? An email link (magic link) would help users without either, but adds email sending.
3. **The invitation:** after the 5th marked country and after the first trip, as above? Or only in the settings?
4. **Deleting an account:** immediately (proposed; simplest and what users expect)? Or after a 7-day grace period in which signing in cancels it?
5. **Order:** the steps go 5.1 → 5.6. Should photos (§5.4) come before sync (§5.3)? Photos need sync for memories to reach other devices, so sync first is proposed.
