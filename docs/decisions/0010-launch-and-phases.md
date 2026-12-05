# 0010 – Launch web and mobile together; new phase order

- **Status:** accepted
- **Date:** 2026-12-05

## Context

The first plan released the web app early (v0.1) to test the idea, then added accounts (v0.2), retention (v0.3), mobile (v0.4) and community (v0.5). The product vision changed:
- Postcards is a global travel app with five areas: map, trips, explore and lists, friends, passport (`ARCHITECTURE.md` §3).
- The mobile app is the main experience: widget, location welcome, haptic stamps and finding trips in the photo gallery are only possible there.
- A first impression with only part of the product is hard to repeat, especially for an audience that arrives from Instagram.

## Decision

1. **Launch on web, iPhone and Android together,** after a closed beta, when the product is mature. The web is the door (shared lists, compare links, public profiles, pages found by search engines); the app is the main experience.
2. **New phases** (`ARCHITECTURE.md` §2):
   - Phase 1: Map & Passport (web).
   - Phase 2: Cities & places.
   - Phase 3: Trips, stored on the device.
   - Phase 4: Account, lists & sharing.
   - Phase 5: Mobile app.
   - Phase 6: Content & polish.
   - Then the closed beta, the launch and after-launch work.
3. **Until launch, the web app is shared only with a small test group.**
4. **Launch criteria**, checked at the end of the closed beta (starting estimates, may be adjusted during the beta):
   - At least 40% of users come back after the first week.
   - At least half of users share a compare link, a list or a card.
   - A new user adds at least 5 places in the first 2 minutes.
   - No critical bugs; App Store and Google Play approval.
5. **The launch waits for no single feature.** If a feature (for example the widget) starts to delay the launch, it moves to after launch.
6. **Older labels.** Earlier documents and code comments use version labels. They map like this:

| Old label | Meaning now |
| --- | --- |
| v0.1 | Phase 1 |
| v0.2: markable territories, city pins | Phase 2 |
| v0.2: trips | Phase 3 |
| v0.2: sign-in, sync, postcards, public profile, home page | Phase 4 |
| v0.3: yearly recap | Phase 3 |
| v0.3: curated country pages | Phase 4 (Explore) |
| v0.3: traveler levels and badge titles | Phase 6 |
| v0.3: day plans, "on this day" | After launch |
| v0.4: mobile | Phase 5 |
| v0.5: community (following, comments) | Phase 4; groups and rankings after launch |

Accepted ADRs are not rewritten; this table is how to read them.

## Consequences

- Phase 1 is not a public release, so it does not need a live link in the README yet.
- Each phase still ends in a working state and goes to the test group.
- Trips (Phase 3) work on the device before accounts exist; the first sign-in uploads them once, like marks.
- The shared packages matter even more: the mobile app reuses `core`, `data`, `tokens` and `i18n`.
