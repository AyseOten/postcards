# 0032. Trips from marks, and first-visit years from trips

Date: 2026-12-09 · Status: accepted (reversible)

## Context
The product owner asked that marking a country on the map or on its page add a trip automatically, and that the first-visit year be changed from Seyahatlerim instead of from a separate row on the country page. They also asked that past trips read as a timeline.

## Decision
- **Trips from marks:**
  - Marking a country "Gittim" or "Yaşadım" adds an undated trip with one stop, titled with the country's name. This happens only when the country was not already marked visited or lived.
  - Nothing is added when any trip already has the country.
  - Existing marks are **not** backfilled. A user with 40 countries would otherwise find 40 bare trips at once.
  - Undoing the mark, or removing it, also removes the automatic trip, but only if nobody has touched it: one bare stop, no dates, flights or spending, never edited.
  - A failure while adding or removing the trip never undoes the mark.
- **Years from trips:**
  - After a trip is saved, each marked country takes the year of its earliest dated trip that has begun.
  - The year changes only when the mark has no year or a later one. Saving a trip never makes a first visit later, and upcoming trips do not count.
- **Timeline:** past trips sit on one rail with a node at each year. Undated trips stay below the rail with a hint to add dates.

## Consequences
- Pure rules in `packages/core/src/trips/auto.ts` (`autoTrip`, `untouchedAutoTrip`, `firstVisitYearsFromTrips`), each with tests. The hooks `useMarks` and `useTrips` apply them.
- Rejected:
  - **A year-only trip:** it needs a new field and a schema change in Supabase.
  - **Backfilling existing marks:** it is noisy, and it would be hard to undo for a user who did not ask for it.
- To revert, pass `null` as the trips repository in `useMarks` and as the marks repository in `useTrips`.
