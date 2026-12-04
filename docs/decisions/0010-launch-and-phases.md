# 0010 – Launch web and mobile together; new phase order

- **Status:** accepted
- **Date:** 2026-12-04

## Context

The first plan released the web app early (v0.1) to test the idea, then added accounts (v0.2), retention (v0.3), mobile (v0.4) and community (v0.5). The product vision changed:
- Postcards is a global travel app that people open on every trip.
- The mobile app is the main experience: location welcome, haptic stamps, widget and finding trips in the photo gallery are only possible there.
- A first impression with only half the product is hard to repeat, especially for an audience that arrives from Instagram.

## Decision

1. **Launch on web and mobile together,** after a closed beta, when the product is mature. The web is the door (public challenge, profile and card pages, link previews); the app is the main experience (`ARCHITECTURE.md` §3).
2. **New phases** (`ARCHITECTURE.md` §2):
   - Phase 1: Map & Passport (web).
   - Phase 2: Cities & places.
   - Phase 3: Account & postcards.
   - Phase 4: Mobile app.
   - Phase 5: Content & polish.
   - Then the closed beta, the launch and after-launch work.
3. **Until launch, the web app is shared only with a small test group,** not announced on Instagram.
4. **Launch criteria**, checked at the end of the closed beta (starting estimates, may be adjusted during the beta):
   - At least 40% of users come back after the first week.
   - At least half of users challenge a friend or share a card.
   - A new user adds at least 5 places in the first 2 minutes.
   - No critical bugs; App Store and Google Play approval.
5. **Older labels.** Earlier documents and code comments use version labels. They map like this:

| Old label | Meaning now |
| --- | --- |
| v0.1 | Phase 1 |
| v0.2: sign-in, sync, trips, postcards, public profile, home page | Phase 3 |
| v0.2: markable territories, city pins | Phase 2 |
| v0.3: traveler levels and badge titles | Phase 5 |
| v0.3: curated country pages | Phase 5 (quick country-guide items) |
| v0.3: day plans, "on this day", yearly recap | After launch |
| v0.4: mobile | Phase 4 |
| v0.5: community | After launch |

Accepted ADRs are not rewritten; this table is how to read them.

## Consequences

- Phase 1 is not a public release, so it does not need the Instagram announcement or a live link in the README yet.
- Each phase still ends in a working state and goes to the test group.
- The shared packages matter even more: the mobile app reuses `core`, `data`, `tokens` and `i18n`.
- Launch comes later than in the first plan. New ideas go to the after-launch list unless something leaves the launch scope.
