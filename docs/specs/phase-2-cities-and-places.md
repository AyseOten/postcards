# Spec: Postcards Phase 2 – Cities & places (draft)

- **Status:** draft, waiting for approval. Nothing here is built yet. Once approved, this file becomes `SPEC.md` and the Phase 1 spec moves to `docs/specs/phase-1-map-and-passport.md`.
- **Date:** 2026-12-06
- Read `ARCHITECTURE.md` (§2, §3, §9, §14) and ADR 0011 first. Phase 2 is web only, has no sign-up, and keeps all data on the device, like Phase 1.

## 1. Problem

Phase 1 stops at countries. Someone who has been to Spain three times sees the same coral shape as someone who changed planes in Madrid. People who mostly travel inside Türkiye see one painted country and nothing to collect. Both groups run out of reasons to come back after the first session.

## 2. Goal

Each country opens up: cities and famous places can be collected under it, with progress you can see ("İspanya: 4 popüler şehirden 1'i") and a one-tap way to put the next one on the wishlist. Türkiye gets its own game: the 81 provinces.

Success, measured with the Phase 1 events (§5.10):
- At least half of the testers who mark a country also mark a city in it.
- Testers who have not been abroad (0 countries other than Türkiye) mark at least 5 provinces.

## 3. Users

The same people as Phase 1, plus the second ring from SPEC.md §3: people who travel mostly inside Türkiye. Shared only with the test group (ADR 0010).

## 4. Data (ADR 0021, written in step 1)

Licences checked on 2026-12-06. Every source is free, needs no account and has no running cost.

| Data | Source | Licence | Identity |
| --- | --- | --- | --- |
| Cities | GeoNames `cities15000` (all places with more than 15,000 people, plus capitals) | CC BY 4.0: credit GeoNames in the app and README | GeoNames ID, e.g. `745044` for İstanbul (`CityId`) |
| City names in Turkish | GeoNames alternate names (`tr`), with Wikidata as fallback | CC BY 4.0 / CC0 | the same GeoNames ID |
| Provinces of Türkiye | GeoNames first-level divisions, mapped to ISO 3166-2 (`TR-34`) | CC BY 4.0 | ISO 3166-2 code |
| UNESCO World Heritage sites, museums, national parks | Wikidata (P757 World Heritage Site ID, coordinates, country) | CC0 | Wikidata ID, e.g. `Q12506` (`PlaceId`) |

- **Not used:** UNESCO's own site list. Its pages use several licences, some of them non-commercial (CC BY-NC-SA 3.0 IGO), which would block paid features later. Wikidata has the same sites under CC0.
- **Which cities are listed** (ADR 0011 §6): capitals, cities with more than 100,000 people, every province seat in Türkiye, and a short hand-picked list of places people travel to that are smaller (Kapadokya, Santorini, Hallstatt, Bodrum…). Search also finds the rest of `cities15000`, so a smaller town can still be marked.
- **Popular cities** for country progress: the five largest cities of each country plus hand-picked tourist cities (`popular.ts`, each with a reason in a comment, like `regions.ts`).
- **Generated, checked-in files**, as for countries, the map and airports (ADR 0002, 0006, 0015): a script writes compact files with ID, country, province, coordinates, population band and TR/EN names; `--check` in the tests makes sure the files match the script; the source date is written into the file. The city's country must be in our country list (a test checks it); territories keep their own code.
- **Loading:** the data is large, so the first page load gets none of it. Cities of one country load when that country is opened or zoomed into; a small search index loads when search is first used. Budget: the map page's first load grows by 0 KB; one country's cities stay under 30 KB compressed.

## 5. Features

### 5.1 Marking a city
- Cities use the same three statuses as countries: Gittim, Yaşadım, İstiyorum (ADR 0011 §3).
- **Country rule** (ADR 0011 §4, a pure function in `packages/core`): marking a city visited or lived makes its country visited if the country is unmarked or on the wishlist. A lived country stays lived. A wishlist city changes nothing. Removing a city changes nothing.
- When the country rule changes the country, the toast says both: "Sevilla · Gittim · İspanya da eklendi · Geri al". Undo restores both.
- A country can still be marked without any city.
- Every city mark can be marked, changed and removed with the keyboard and a screen reader from the list (§5.3), like countries.

### 5.2 Pin view
- The map gets a second view next to the painted one: a "Ülkeler | Şehirler" switch in the same corner as "Düz | Küre". The choice is remembered.
- **Şehirler** view: countries are drawn in a quiet neutral color with their status shown only as a thin outline; marked cities and places are pins in their status color.
- **Clustering:** when pins overlap on screen, they merge into one round badge with a count and the country's flag ("İtalya · 6"). A tap on a cluster zooms in until it splits. Pure function in `packages/core` (pins + zoom → clusters), so mobile can reuse it.
- Pins show names when zoomed in, with the same label rules as country names (Phase 1 §5.1): same text size at every zoom, halo, decorative for screen readers.
- **Marking from the map:** in the Şehirler view, zooming into a country shows its listed cities as small hollow dots. A tap on a dot opens the same status menu as for countries. A tap anywhere else in the country opens the country menu as today.
- The globe shows the same pins; clustering works the same way.
- Painting cities or provinces by their borders is after launch (ADR 0011 §5).

### 5.3 Cities in the country list and the country detail
- In the country list (Phase 1 §5.3), a marked country's row can expand to show its cities. Each city row has the same stamp-shaped toggles (✓ ⌂ ☆).
- The country detail (Phase 1 §5.2) gets a **"Şehirler"** section:
  - **Progress:** "4 popüler şehirden 1'i" with a small ring, then the popular cities as chips: marked ones in their status color, unmarked ones dashed with a ☆ to add them to the wishlist in one tap.
  - "Başka bir şehir ekle" opens a search limited to that country.
- Search (Phase 1 §5.3) also finds cities and places, shown as "Sevilla · İspanya". Case- and accent-insensitive, Turkish and English names.

### 5.4 81 provinces of Türkiye
- A province counts as visited when any visited or lived city or place in it is marked. For most provinces, marking the province seat is the quickest way (e.g. "Bayburt").
- In Türkiye's detail, the "Şehirler" section shows "81 ilden 12'si" and the provinces grouped by the seven geographical regions (Marmara, Ege, Akdeniz, İç Anadolu, Karadeniz, Doğu Anadolu, Güneydoğu Anadolu), each with its own progress.
- In the Şehirler view, Türkiye's 81 province seats are always shown as dots when Türkiye is in view, so it can be played like a sticker book.

### 5.5 Places: UNESCO sites, museums, national parks
- **UNESCO World Heritage sites** (all of them, about 1,200) come first; marked like cities, shown as pins with a small landmark icon.
- **Museums and national parks**: a hand-picked list (about 100 famous museums, about 100 national parks) from Wikidata, so the list stays meaningful instead of listing every small museum.
- A place belongs to a country and, when it is inside a listed city, to that city. A place spread over several countries (some UNESCO sites) counts for each of them.
- Marking a place visited follows the same country rule as a city (§5.1).

### 5.6 Collections and stamps
New collections in the Pasaport tab, computed from marks like the Phase 1 ones (nothing extra stored):
- **81 İl** ("81 ilden 12'si") and one per geographical region of Türkiye.
- **Başkentler:** world capitals, and per continent ("Avrupa başkentleri 9/44").
- **Dünya Mirası:** UNESCO sites visited ("23 UNESCO alanı"), with steps at 10, 25 and 50; and "Türkiye'deki UNESCO alanları x/N".
- **Popüler şehirler** of a country: completed when all its popular cities are visited ("İspanya'yı keşfettin").

Stamps stay one per country; cities and places appear inside the country's stamp detail, not as separate stamps, so the passport does not become a long list.

### 5.7 Stats, celebrations and the share card
- **Stats** (Phase 1 §5.4): cities visited, provinces of Türkiye, UNESCO sites. Shown as tiles in the Pasaport tab; the summary card above the map does not change, so the map stays clean.
- **Celebrations** (Phase 1 §5.10): marking a city never plays the full celebration. A new city gets the toast with its count ("Sevilla · İspanya'da 2. şehir"). Completing a collection from §5.6 is celebrated like any collection. A new country through the country rule is celebrated as a new country.
- **Share card** (Phase 1 §5.6): one more line, "48 şehir · 12 UNESCO alanı", only when the numbers are not zero. Still no notes, years, dates or wishlist.

### 5.8 Compare link, version 2
- `v=2` adds visited and lived city IDs in a new `ci` field, e.g. `/friends/compare?v=2&n=Ayşe&c=TR,ES&w=JP&ci=745044,2510911`. Version 1 links keep working (Phase 1 §5.12 reading rules).
- **Length limit:** at most 200 cities go into the link (the most recently marked); a short note in the dialog says so. Above that, the link would get too long for some apps.
- The result page adds a line: "İkiniz de gittiniz: İstanbul, Roma, Sevilla".
- Privacy is the same: only IDs and the nickname; no notes, years, dates or wishlist cities.

### 5.9 Storage
- `CityMarksRepository` and `PlaceMarksRepository` in `packages/data`, local implementations under `postcards.cityMarks.v1` and `postcards.placeMarks.v1`, with the same validation and try/catch rules as countries (Phase 1 §5.7).
- A city or place mark and the country change it causes are saved together: if one fails, neither stays (no city without its country).

### 5.10 Analytics
- New events: `city_marked` (status, source: map | list | detail | search), `place_marked` (kind, status), `city_view_opened`. No city names or IDs are sent, only the counts and kinds.

### 5.11 Layout and accessibility
Same rules as Phase 1 §5.16: no fixed device sizes, 44 px tap targets (city dots get an invisible 44 px tap area), colour never the only signal (pins also differ by shape: ✓ filled, ⌂ house, ☆ hollow), WCAG AA, light and dark mode, all text from i18n (TR/EN).

## 6. Build order (one step per PR)

1. ADR 0021 (data sources and licences); generator scripts and checked-in city, province and place files; `CityMark`, `PlaceMark` and the country rule in `packages/core`, with tests.
2. `CityMarksRepository`, `PlaceMarksRepository` in `packages/data`; cities in search, the country list and the country detail (§5.1, §5.3).
3. Pin view with clustering, flat map and globe (§5.2).
4. 81 provinces (§5.4) and the new collections (§5.6).
5. Places: UNESCO sites first, then museums and national parks (§5.5).
6. Stats, celebrations, share card and compare link v2 (§5.7, §5.8).

## 7. Open questions (decide before the step that needs them)

| Question | Proposal | Needed by |
| --- | --- | --- |
| Territories such as Greenland, Puerto Rico or Hong Kong (now "işaretlenemez") | Markable like Antarctica: they count in their own "Topraklar" collection, not in the country count or world % | Step 1 |
| Does a province count from any marked city in it, or only from its seat? | Any visited or lived city or place in it (§5.4) | Step 4 |
| Are museums and national parks worth it in Phase 2, or only UNESCO sites? | UNESCO in Phase 2; museums and parks only if step 5 stays small | Step 5 |
| Maximum cities in a compare link | 200 (§5.8) | Step 6 |

## 8. Out of scope for Phase 2

| Not in Phase 2 | Phase |
| --- | --- |
| Trips, routes, flights, timeline, calendar, countdown, yearly recap, return trips | 3 |
| Sign-in and sync, postcards and photos, Explore and lists, following | 4 |
| Painting cities or provinces by their borders | After launch |
| Real rarity from user counts | After launch |

## 9. Acceptance criteria

- [ ] Marking a city visited makes an unmarked or wishlist country visited; a lived country stays lived; a wishlist city and removing a city change nothing. Unit tests cover all four.
- [ ] Undo after "Sevilla · İspanya da eklendi" removes both marks.
- [ ] Searching "sevilla", "Seville" or "SEVİLLA" finds Sevilla; "kapadokya" finds Kapadokya.
- [ ] The first load of the map page is no larger than in Phase 1 (a build-size check fails otherwise).
- [ ] The generated city and place files match their scripts (`--check`), carry the source date, and every city's country is in our country list.
- [ ] GeoNames is credited in the app's "about the data" text and in the README.
- [ ] In the Şehirler view, overlapping pins form a cluster with a count; tapping it zooms in until it splits; names show when zoomed in.
- [ ] A city can be marked, changed and removed from the country list with the keyboard and a screen reader alone.
- [ ] Türkiye's detail shows "81 ilden N'i" and the seven regions with progress.
- [ ] A compare link v2 carries only the nickname and country and city IDs (a test checks it); a v1 link still opens; more than 200 cities are cut to 200.
- [ ] Marking a city never shows confetti; completing a new collection does, once.
- [ ] Works at 360 px with no sideways scroll, on the iPhone (WebKit), Android and desktop end-to-end runs; light and dark mode.
- [ ] Unit tests cover every new function in `packages/core` and the new repositories.
