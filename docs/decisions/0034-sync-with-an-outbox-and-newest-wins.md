# 0034. Ongoing sync with an outbox, cursors and "the newest record wins"

Date: 2026-12-09 · Status: accepted (product owner, 2026-12-09)

## Context
Since Phase 4 the device's data goes to the account once, at the first sign-in (ADR 0026). Later changes stay on the device. The app must stay offline-first: it works without a network and without an account, and the account is a backup and a bridge between devices. The schema already has `updated_at` and `deleted_at` on every synced table, with RLS so each user sees only their rows (ADR 0028).

## Decision
- **Outbox on the device.** While signed in, the local repositories record each saved or removed key with its time in a small outbox in localStorage. The UI keeps using the same repositories (CLAUDE.md: the UI never touches storage or Supabase).
- **Tombstones for deletions.** A removal is pushed as the row with `deleted_at` set, so other devices learn about it. No hard deletes from the client.
- **Two times per row.**
  - `updated_at` stays the record's own time, set by the device that changed it; it decides conflicts.
  - A new `synced_at` column is set by a server trigger whenever the row is written; it is the pull cursor. A device with a wrong clock, or an old offline change sent late, can then neither hide a row from other devices' cursors nor win over a newer edit.
- **Pull by cursor.** Each table keeps the highest `synced_at` seen; a pull asks only for rows written after it.
- **The newest record wins**, by the record's own `updatedAt`, whole record. This is the same rule as the first-sign-in merge, so there is one rule to explain and test.
- **Triggers, no realtime:** app open, tab visible, back online, 3 s after the last change, after sign-in, and "Tekrar dene"; one sync at a time.

## Alternatives considered
- **Supabase Realtime.** Live updates, but a socket per open tab and more battery on phones; not needed to keep devices in step. It can be added later on top of the same merge.
- **Field-level merging or CRDTs.** Better for two people editing one trip at once, but this is a personal app where one person uses several devices; much more code and testing for a rare case.
- **Sending the whole collection every time.** Simple, but heavy with 200 trips and many memories, and deletions would still need tombstones.

## Consequences
- A field changed on one device and another field of the same record changed on a second device before syncing: the later whole record wins and the earlier change is lost. This is rare for one person, and it is written in the spec.
- Tombstones accumulate; a later job can remove those older than 90 days.
- One new migration: the `synced_at` column (with an index per user) and a trigger that sets it to `now()` on insert and update, on the five synced tables. It must be run in the Supabase SQL Editor before the sync engine PR is merged, as with #150.

## Amendment (2026-12-10, quality round, product owner)
"The newest record wins" stays, but a loss is never silent any more.
- **Keep the loser.** When a pull finds that a newer change from another device overtook a change still waiting on this device, the engine keeps this device's version as a **conflict**: the record as saved here, or as it was when removed here.
- **No false alarms.** No conflict is kept when the same data arrived; times are ignored, since a mark keeps its change time in `createdAt`.
- **The notice.** The web shows one notice at a time:
  - "“Roma” seyahati başka bir cihazda daha yeni değiştirildi; bu cihazdaki değişikliğin kaydedilmedi."
  - If the record was removed there: "… başka bir cihazda silindi …".
  - If it was removed here and changed there later: "Bu cihazda sildiğin … geri geldi."
- **Choices.**
  - **"Bu cihazdakini kullan"** (or "Yine de sil") writes this device's version back as the newest change, and the next sync sends it.
  - **"Tamam"** keeps the newer version.
- **Where conflicts live.** They are kept in `postcards.sync.conflicts.v1`, one per record, for the signed-in user only.
- **Alternatives.** Field-level merging (e.g. checklist items and expenses of one trip merged by item) was offered and not chosen for now: much more code for a rare case. It can come later on top of this.
- **Phone.** The phone gets the notice with sign-in (mobile step 6).
