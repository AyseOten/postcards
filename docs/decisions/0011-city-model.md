# 0011 – City model

- **Status:** accepted (data source still to be chosen)
- **Date:** 2026-12-05

## Context

Phase 2 adds cities as a second level under countries. Türkiye's 81 provinces are part of the same model: someone who has not traveled abroad starts with them. Users see progress per country, for example "İspanya: Madrid ✓ · Barselona, Sevilla, Valensiya gezilmedi — 4 popüler şehirden 1'i", and can put the next city on the wishlist with one tap.

## Decision

1. **Identity.** A city is identified by a stable ID from the source data (`CityId`), never by its name. This is the same rule as ISO codes for countries: names differ between languages and spellings ("Istanbul", "İstanbul", "Constantinople").
2. **Types.**
   - `CityMark { cityId, countryCode, status, createdAt }` in `packages/core`.
   - A `city_marks` table with primary key `(user_id, city_id)` (`ARCHITECTURE.md` §7, §9).
   - The country code is stored with the mark so that country stats do not need the city data.
3. **Statuses.** Cities use the same three statuses: Gittim, Yaşadım and Gitmek istiyorum.
4. **Rules** (pure functions in `packages/core`):
   - Marking a city visited or lived makes its country visited, if the country is unmarked or on the wishlist. A lived country stays lived.
   - A wishlist city does not change its country. Removing a city does not change its country.
   - A country can be marked without any cities.
5. **Map: cities are pins, never painted.**
   - Cities (and places) appear in the pin view: names when zoomed in, clusters when zoomed out ("6 pins in Italy"). Countries stay painted in the painted view (`ARCHITECTURE.md` §3).
   - The 81 provinces collection shows pins and progress (x/81).
   - Painting cities or provinces by their borders (a Türkiye province map, US states, Italian regions) is after launch. The model is ready for it: a mark is keyed by a stable ID, so a border shape with the same ID can be painted later without changing stored data.
6. **Which cities.**
   - Capitals, large cities (roughly population above 100,000) and important small places added by hand (Kapadokya, Santorini, Hallstatt).
   - Search can also find places that are not on the list.
7. **Data source: to be decided at the start of Phase 2.** The candidates are GeoNames (CC BY 4.0, needs attribution) and Natural Earth (public domain); province borders need an openly licensed source. The licences will be checked then and recorded in this ADR, as was done for country data (ADR 0002).

## Consequences

- Country rules and stats keep working without city data, so Phase 1 is unaffected.
- City data is large, so it is loaded only when needed (for example per country or on search), not in the first page load.
- The compare link (SPEC.md §5.12) gets city codes in a new format version.
- Cities appear in the country list under the map: a country row expands to show its cities, and they can be marked there.
- Places (museums, UNESCO sites, `PlaceMark`) follow the same identity rule.
