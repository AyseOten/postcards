# 0021 – Country pages and lists before cities

- **Status:** proposed
- **Date:** 2026-12-06
- Amends the phase order in ADR 0010 and `ARCHITECTURE.md` §2.

## Context

After Phase 1, the next phase was cities and places (ADR 0011). A draft spec for it was written (PR #52), but the product owner reviewed the order:
- What travelers save and share most on Instagram is not the cities they have been to, but **what a country is good for and what to buy there**: "Japan is perfect for shopping", "PS5 and Shiseido are cheaper in Japan".
- Cities add a second level to the map, which makes it more complex before the first level has settled with testers.
- The app is global. A Türkiye-only feature such as the 81 provinces should come as a general "regions of a country" feature, not as the next phase.

## Decision

1. **New order:**

   | Phase | Contents |
   | --- | --- |
   | 2 | Country pages & lists: own ratings, lists, routes and list share links, curated lists and tips. On the device. |
   | 3 | Trips: countdown, timeline, flights, yearly recap. Unchanged. |
   | 4 | Account & sharing, plus synced lists with revocable links and community ratings. |
   | 5 | Cities & places (was Phase 2): the parked draft in PR #52, with regions of a country instead of a Türkiye-only feature. |
   | 6 | Mobile app (was Phase 5). |
   | 7 | Content & polish (was Phase 6). |

2. **Ratings and lists start on the device.**
   - A person rates only the countries they marked visited or lived, and sees only their own ratings.
   - Community averages need accounts and abuse protection, so they wait for Phase 4.
3. **Lists are shared through the link itself, like the compare link (Phase 1 spec §5.12).** No server copy exists, so there is no running cost, but the link cannot be revoked. Phase 4 adds short links that can be revoked.

## Older labels

| Label in older documents | Meaning now |
| --- | --- |
| Phase 2: cities & places | Phase 5 |
| Phase 4: Explore and country pages, lists, list share links | Phase 2 (on the device); syncing and revocable links stay in Phase 4 |
| Phase 5: mobile | Phase 6 |
| Phase 6: content & polish | Phase 7 |

Accepted ADRs are not rewritten; this table is how to read them. `ARCHITECTURE.md`, `README.md` and the Phase 1 spec use the new numbers.

## Consequences

- No data changes: cities can still be added later without touching stored country marks (ADR 0011).
- The Explore tab stops being "coming soon" in Phase 2.
- Trips can still refer to a city later; until Phase 5 a trip stop is a country.
