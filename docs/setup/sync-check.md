# Checking ongoing sync with a real account

Phase 4 sync (spec `docs/specs/phase-4-sync.md`, ADR 0034) cannot run in CI, which has no
Supabase keys. The engine is tested with two fake devices (`packages/data/src/sync-engine.test.ts`)
and the outbox in a real browser (`e2e/marking.spec.ts`). This is the manual check with the real
account, before the App Store.

**Before:** the `synced_at` migration (`supabase/migrations/20261210000000_sync_cursor.sql`) has
been run (done on 2026-12-09).

## Two browsers, one account

Use two browsers, or a normal and a private window: **A** and **B**. Sign in to both with the
same Google or Apple account (Ayarlar → "Google veya Apple ile giriş yap").

| # | Do | Expect |
|---|---|---|
| 1 | In A, mark a new country "Gittim". | Within a few seconds Ayarlar in A says "Yedeklendi" and "Son eşitleme: (now)". |
| 2 | Switch to B's tab. | The country is marked on B's map without a reload. |
| 3 | In B, change it to "Yaşadım". Switch to A. | A shows "Yaşadım". |
| 4 | In A, add a trip with a stop. Switch to B. | The trip is in B's Seyahatler. |
| 5 | In B, delete the trip. Switch to A. | The trip is gone from A too. |
| 6 | In A, turn the network off (DevTools → Network → Offline), add a memory. | Ayarlar says "Çevrimdışı · sonra gönderilecek". |
| 7 | Turn the network back on. Switch to B. | A says "Yedeklendi"; B shows the memory. |
| 8 | Both offline: edit the same trip's title in A, then in B. Both online, switch tabs a few times. | Both end with B's title (the later change wins). |
| 9 | Sign out in A. Make a change in A. | Nothing is sent; B does not change. |

## If something goes wrong

- Ayarlar says "Eşitlenemedi": tap it to try again; if it stays, the browser console shows the
  table and the database error (for example a row over a limit).
- Note the step number and send a screenshot of Ayarlar and of the console.
