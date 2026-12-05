# 0014 – Features without a running cost are free; entitlements

- **Status:** accepted
- **Date:** 2026-12-05

## Context

Postcards will have paid features later. Some features cost us money every time they are used (AI requests, photo storage); most cost almost nothing (marks, notes, trips, lists, sharing, cards made on the device). Locking a free-to-run feature makes the free app feel incomplete and slows sharing, which is how the app grows. No ads are planned.

## Decision

1. **Principle.** A feature that has no server, storage or AI cost for us is free for everyone, without limits. Only features with a real running cost can be paid:
   - an AI trip plan (each request has an API cost);
   - unlimited and high-resolution photos (storage cost).
   Free users get a reasonable photo quota.
2. **Entitlements, not plan names.** The UI and the server never check `plan === 'premium'`. They ask an `Entitlements` object built by a pure function in `packages/core`:
   - `has('ai-trip-plan')`, `has('unlimited-photos')`, `has('high-res-photos')`
   - `limit('photos-per-postcard')`, `limit('photos-total')`, `limit('ai-plans-per-month')`
   The mapping from plan to entitlements is in one table in `packages/core`, so changing what a plan includes or a quota is a one-file change with tests.
3. **The server decides.** The plan is stored on the profile and changed only by the server (for example after a verified store purchase). Clients cannot write it (RLS). Paid endpoints (photo upload URL, AI plan) check the entitlement and the quota on the server, not only in the UI.
4. **Ready, but off.** Until paid features launch, everyone gets the free entitlements, and no payment code exists. The plan field and the entitlement checks are built with accounts (Phase 4).

## Consequences

- Adding a paid feature means adding an entitlement and a server check, not touching every screen.
- Quotas live in code (one table), not in this public document; the numbers can change without an ADR.
- Payment providers, store rules and prices are decided later and are not part of the public repository.
