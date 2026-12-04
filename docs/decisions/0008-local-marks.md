# 0008 – Storing marks locally

- **Status:** accepted
- **Date:** 2026-12-04

## Context

In v0.1, marks live in the browser (SPEC.md §5.7): key `postcards.marks.v1`, every storage access in try/catch, and the app keeps working for the session when storage is unavailable. In v0.2 the same marks move to Supabase, so validation must not be tied to localStorage.

## Decision

1. **One validator in `packages/core`.** `checkMark()` checks:
   - the code is markable;
   - the status is valid;
   - `createdAt` is a timestamp;
   - the optional first-visit year is valid;
   - the optional note is at most 280 characters, counting an emoji as one.

   It returns a clean copy (trimmed note, no unknown fields), or a list of error codes. UI messages will map these codes to i18n. Every repository uses it, local now and Supabase later.
2. **Hand-written, no Zod for now.** The rules are few and the bundle stays small. Zod can be reconsidered in v0.2 together with forms and Supabase.
3. **First-visit year: 1900 to the current year.** A future trip belongs on the wishlist, not as a visit year.
4. **Broken stored data is skipped on read, never deleted on read.** Valid marks load and invalid entries are ignored. Storage is only rewritten when the user changes a mark. A bug or an older app version therefore cannot wipe data just by opening the page.
5. **One mark per country.** On read the newest one wins; `upsert` replaces by country code.
6. **Memory first, storage second.** Marks are loaded once per repository instance and every change is written through. If storage is missing, blocked or full, the in-memory marks keep the session working.
7. **No sync between tabs in v0.1;** the last write wins. Sync comes with Supabase in v0.2.

## Consequences

- The UI gets `InvalidMarkError` with error codes when it tries to save an invalid mark. Forms should check with `checkMark()` first to show inline messages.
- On first sign-in in v0.2, local marks go through the same validator before upload.
