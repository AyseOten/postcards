# 0023 – The country note becomes "Anıların" (memories)

- **Status:** proposed
- **Date:** 2026-12-07
- Amends Phase 1 spec §5.2 (country note) and the Phase 3–5 data model in `ARCHITECTURE.md` §9.

## Context

Phase 1 gave every marked country one note of up to 280 characters, in the country detail on the map. The product owner explained what people write there: "it is really a diary: we went here and there, it was lovely, these friends were with us." That does not fit one short field, and it is hidden on the map, not on the country page.

The plan already had the same idea three more times:
- Phase 4 **postcards**: a date, a note and photos per country;
- Phase 3 **trips**: a free-text "companions" field and a "stay note" on every stop;
- Phase 5 **city marks**: a note per city.

The product owner asked for nothing to be kept twice: "tekrar olan şeyleri söyle, kalabalık yapmasın".

## Decision

1. **One kind of personal writing: the postcard, shown as "Anıların".**
   - It is the `Postcard` from `ARCHITECTURE.md`, built now as text on the device. Fields: an optional year or month, the text (2,000 characters), companions as plain names (up to 10) and a short "places" line. Up to 50 per country.
   - Phase 4 adds photos, sync and a private/public choice to the same records; no second model.
   - Shown on the country page of a visited or lived country only, like ratings (Phase 2 spec §5.8).
2. **The country note is moved into a memory, then removed from the mark.**
   - A one-time migration on load writes a memory with the note's text (dated with the first-visit year when there is one), then clears the note. The memory is written first and has a fixed ID per country, so a crash or a second run never loses or duplicates anything.
   - `CountryMark.note` stays readable for this migration and for old data; nothing writes it any more.
   - The country detail drops the note field and links to the memories instead.
3. **Overlaps removed from later phases:**
   - `Trip.companions` and `TripStop.stayNote` (Phase 3): who was there and what happened are on the trip's memories (`Postcard.tripId`).
   - `CityMark.note` (Phase 5): a memory can name a city (`Postcard.cityId`).
   - The first-visit year stays on the mark: it is one tap, drives the passport stamp and "Bu yıl", and many people will never write a memory.
4. **Private by default.** Memories and names stay on the device and are never part of a share link, card, link preview or analytics event (`ARCHITECTURE.md` §13).

## Consequences

- People can write as much as they want about a country, in one place, and photos join later without moving anything.
- Removing the note field changes the country detail, so its tests change; the migration has its own tests in `packages/data`.
- Companion names are other people's names. They never leave the device in Phase 2; in Phase 4 they stay private unless the user shares a memory.
- Phase 3 and 4 specs start from this model instead of defining their own notes.
