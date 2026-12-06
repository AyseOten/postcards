# 0007 – Domain rules for v0.1

- **Status:** accepted
- **Date:** 2026-12-04

## Context

SPEC.md §5.4 and §5.5 define travel stats, traveler titles, stamps and collections. They are pure functions in `packages/core/src/rules`, computed from the user's marks and never stored (ARCHITECTURE.md §3). A few details were not in the spec and were decided before coding.

## Decision

1. **"Lived" counts as "visited" everywhere:** country count, world percentage, title, stamps, collections and continents. Wishlist marks count only toward the wishlist size.
2. **Antarctica** (a special region, ADR 0005) counts toward continents visited and the all-continents collection. It does not count toward the country count, world percentage, "first N countries", or "latest country", and it earns no country stamp. **Update 2026-12-05 (user's decision, SPEC §5.5):** it earns a separate "Kutup Damgası" in the passport, shown apart from the country stamps and never counted as a country.
3. **Most visited continent:** the continent with the most visited/lived places. A tie goes to the continent reached first, i.e. the one with the earliest marked place.
4. **A stamp's date** is when the country was marked (`createdAt`), not the optional first-visit year.
5. **Latest country** is the most recently added visited or lived country; wishlist marks are ignored.
6. **Input is cleaned first** (`normalizeMarks`): unknown codes and statuses are dropped, and if a country appears twice, the newest mark wins. Repositories already keep one mark per country; this keeps the rules safe on any input.
7. **Ids in core, names in i18n.** Titles (`TravelerTitleId`) and collections (`CollectionId`) are ids; their TR/EN names are in `packages/i18n`. A web test fails if an id has no name in every language.

## Consequences

- Changing a rule, such as the title thresholds or what counts for a collection, changes no stored data.
- The "show a celebration once" behavior (SPEC.md §7) needs to remember which collections were already celebrated. That is UI state stored through `packages/data`, and it is added with the passport screen.
