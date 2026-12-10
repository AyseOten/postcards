# Spec: Postcards Phase 4 – Ongoing sync

Status: accepted and built (2026-12-09): #164 outbox, #168 engine, #169 triggers and card states. Decision record: ADR 0034. Manual check with the real account: `docs/setup/sync-check.md`.

## 1. Problem

Today the account gets the device's data **once**, at the first sign-in on that device. Changes made after that are not sent: a country marked yesterday, a new trip or a memory exists only on the device where it was made, and the other devices never see it. The account card still says "Yedeklendi", which is not true for those changes. This must be fixed before the App Store.

## 2. Goal

While signed in, every change is sent to the account and every device shows the others' changes, without the user doing anything, and the app keeps working offline as it does now.

- A change reaches the account within a few seconds when online, or as soon as the device is back online.
- Another device shows it when it opens the app, returns to the tab, or comes back online.
- Deleting is synced too: a deleted country, trip or memory disappears everywhere.
- The card tells the truth: "Yedeklendi · az önce", "Eşitleniyor…", "Çevrimdışı · değişiklikler sonra gönderilecek", or "Eşitlenemedi · Tekrar dene".

## 3. What is synced

The five collections that already go to the account at the first sign-in: country marks, ratings, lists and routes, memories, trips (with their checklist and reservations).

Not synced, as before:
- trip documents (device only, spec 3.5 §5.4);
- spending stays inside the trip record as today;
- weather and rate caches;
- preferences (language, theme, home currency): they stay per device in this step.

## 4. How it works

The plain rules; the details are in ADR 0034.

1. **Outbox.** Each local repository, while signed in, notes what changed: "this trip was saved", "this country was removed", with the time. The note survives a reload or a closed tab (localStorage).
2. **Push.** The outbox is sent as rows. A removal is sent as the same row with `deleted_at` set (a "tombstone"): the schema already has this column and the RLS policies already allow it. Sent notes are cleared only after the account accepts them.
3. **Pull.** The device asks for rows written since its last pull (a cursor per table on a new `synced_at` column that the server sets), so a pull is small. The record's own `updated_at` still decides conflicts.
4. **Merge: the newest wins**, per record, by its own `updatedAt` (the rule already used at the first sign-in, ADR 0026).
   - A newer remote row replaces the local one.
   - A newer tombstone removes it.
   - An older remote row is ignored; the local one is pushed again.
5. **When:**
   - after the first-sign-in upload;
   - when the app opens;
   - when the tab becomes visible again;
   - when the browser comes back online;
   - three seconds after the last local change (changes made together are sent together);
   - and from "Tekrar dene".
   - Never more than one sync at a time.
6. **Signing out** stops syncing; the data stays on the device, as today. Signing in as another person on the same device keeps today's first-sign-in rules.

## 5. User-facing

- **Ayarlar, account card:** the chip shows the state from §2 instead of a fixed "Yedeklendi"; under the email, "Son eşitleme: 14:32". No new screen.
- **Changes from another device:** they appear in place, with no banner; an open form is not overwritten while the user is typing (the change applies when the form closes).
- **All text** from i18n (TR/EN).

## 6. Privacy and limits

- Nothing new leaves the device: the same tables and the same RLS rules (ADR 0028).
- Tombstones keep only the key and the time. A tombstone older than 90 days can be removed by a later cleanup job.
- The limits stay as they are (200 trips, etc.); a pushed record over a limit is rejected by the database and shown as "Eşitlenemedi".

## 7. Tests

- **data** (fake remote tables):
  - outbox: saving and removing are noted, survive a reload, and are cleared only after a successful push;
  - push sends tombstones for removals;
  - pull uses the cursor;
  - merge: newer remote wins, older remote loses and is re-pushed, a tombstone removes, the same record edited on two devices keeps the newest;
  - a failed push keeps the outbox;
  - two syncs never overlap.
- **web:**
  - the card shows each state;
  - a change triggers a sync after 3 s;
  - coming back online syncs.
- **Manual (needs the real Supabase):** two browsers signed in to the same account; mark a country in one, see it in the other after a tab switch; delete it, see it go.

## 8. Build order

Each step is a small PR.

1. Outbox and tombstones in the local repositories (data, tests), and the `synced_at` migration (to be run in the Supabase SQL Editor before step 2 is merged).
2. The sync engine: push, pull with cursors, merge (data, tests).
3. Triggers and the account card states (web, tests).
4. e2e with a fake account; the manual two-browser check with the real account.

## 9. Not in this step

- Realtime (seeing a change without a tab switch).
- Syncing preferences.
- Conflict merging inside a record (two people editing different fields of the same trip): the newest whole record wins. Since 2026-12-10 the losing change is kept and shown, with "Bu cihazdakini kullan" (ADR 0034 amendment).
