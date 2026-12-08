# Spec: Postcards Phase 3 – Trips

- **Status:** done (2026-12-08, last step PR #102); approved by the product owner (2026-12-07), with the answers in §6 and §7.
- **Earlier phases:** `docs/specs/phase-1-map-and-passport.md`, `docs/specs/phase-2-country-pages-and-lists.md`. Code cites "Phase 3 spec §…".
- Read `ARCHITECTURE.md` (§2, §9, §13) and ADR 0015, ADR 0023 and ADR 0026 first. Phase 3 is web only, has no sign-up, and keeps all data on the device. It works offline once loaded, except exchange rates (§5.6), which use the last ones saved.

## 1. Problem

The map says where someone has been, but not when, how or with what. Trips live in calendar entries, boarding passes in mail and spending in a notes app. Before a trip there is nothing to look forward to in the app; after it, nothing ties the countries, flights and memories of that one trip together.

## 2. Goal

The "Seyahatler" tab stops being "coming soon":

- trips by year, upcoming ones first with a countdown;
- a trip with its stops (countries, in order, with dates), flights and spending;
- one tap to put a finished trip's countries on the map;
- a calendar file for any trip;
- a yearly recap.

Success (analytics, §5.9):

- at least a third of testers with marks create a trip;
- at least half of the trips have dates.

## 3. Users

The same travellers as Phases 1–2: they plan the next trip and remember the last one. They often travel with a phone in airplane mode, so offline use matters.

## 4. Data (on the device)

| Key | Content |
|---|---|
| `postcards.trips.v1` | Trips with their stops, flights and expenses |
| `postcards.rates.v1` | The last exchange rates and their date |
| `postcards.preferences.v1` | Adds the home currency (§5.6) |

- **Trip:**
  - a title (up to 60 characters; it defaults to the first stop's country);
  - optional start and end dates;
  - stops;
  - flights;
  - expenses;
  - created and updated times.
- **No status field:** it follows from the dates. Upcoming if it starts after today; ongoing if today falls inside it; past if it has ended; "tarihsiz" without dates.
- **Stop:** a markable country, an optional place line (free text up to 60 characters, until cities in Phase 5), optional arrival and departure dates, and how the traveller came from the previous stop (flight, train, car, bus, boat, other).
- **Flight:** from and to IATA codes (ADR 0015), a date and an optional flight number.
- **Expense:** an amount, its ISO 4217 currency (default: the stop country's currency), a category (Konaklama, Ulaşım, Yemek, Alışveriş, Aktivite, Diğer), an optional short note and an optional date.
- **Limits:** 200 trips, 30 stops, 50 flights and 300 expenses per trip.
- Who was there stays on memories (ADR 0023); a trip shows the memories of its countries that fall within its dates.

## 5. Features

### 5.1 Seyahatler tab

- **Top:**
  - "Yeni seyahat" (free; opens the form, §5.2);
  - a small summary of past trips: trips, countries, flights, km.
- **Yaklaşan:** upcoming and ongoing trips, soonest first, each with a countdown ("12 gün kaldı", "Bugün başlıyor", "Şu an seyahattesin").
- **Timeline:** past trips grouped by year, newest first, with month and country flags; each year ends with its recap (§5.8).
- **Tarihsiz:** trips without dates, at the end.
- **Empty state:** an invitation and "Yeni seyahat"; with marks, a suggestion to add the last visited country as a trip.
- **AI trip plan:** not in this phase. "Yeni seyahat planı oluştur" comes with accounts and payments (ADR 0026).

### 5.2 A trip

- **Form:**
  - title;
  - dates (start, end; end not before start);
  - stops, added by country search, ordered by dragging or the "…" menu (up, down, remove);
  - each stop's dates and transport.
  - It saves as you go, like lists, with undo for removals.
- **Trip page:**
  - a header with title, dates, length in days and country flags;
  - the route as a small map (stops in order, with lines; flights as arcs);
  - stops;
  - flights;
  - spending;
  - the memories of its countries within its dates, linking to them.
- **After a past trip is saved,** an offer: "Bu ülkeleri haritada Gittim olarak işaretle?" with the countries not yet visited or lived. One tap marks them, with undo. Never automatic.
- **"…" menu:** Düzenle, Takvime ekle (§5.7), Sil (with undo).

### 5.3 Flights

- Add a flight with two airport fields. Search works by code, airport name and city, without regard to case or accents, from the airport data (ADR 0015, generated and checked in, loaded only on the trips screens). Then a date and an optional flight number.
- **Shown:** "IST → HND · 9.000 km" and the date.
- **Flight stats** in the tab's summary and on the trip: flights, km (great-circle distance), airports.

### 5.4 Countdown

- Days to the start of upcoming trips, in the tab and on the trip page.
- **Privacy:** never in a share link, card or preview (ARCHITECTURE §13).

### 5.5 Map

- The trip page's small map draws the stops and flights of that trip only.
- The main map does not change in this phase; marking stays the user's choice (§5.2).

### 5.6 Spending

- Add expenses on a trip (amount, currency, category, note, date).
- **Totals:**
  - by category and in all;
  - in each currency as entered, and converted to the **home currency** (Pasaport → Ayarlar: TRY for Turkish, else EUR at first; any ISO currency).
- **Rates:** the European Central Bank's daily reference rates (free, no key), fetched through our own route `/api/rates` (cached for 12 hours on the server) and saved on the device with their date. Offline, the last saved rates are used and their date is shown ("Kur: 6 Aralık").
- **Rounding and gaps:** amounts are stored as entered and converted only for display, rounded to whole units. A currency the ECB does not publish is shown unconverted, with a note.
- **Privacy:** spending is private. It never goes into a link, card or analytics.

### 5.7 Add to calendar

- "Takvime ekle" downloads an `.ics` file made on the device: the trip as an all-day event, plus each flight as an event on its date with the airports in the title.
- Without dates the action is hidden.

### 5.8 Yearly recap

- At the end of each year in the timeline: trips, new countries, flights, km, days away and, privately, total spending in the home currency.
- **"Yılı paylaş"** makes a share card (post and story, like the passport card): the year, trips, countries with flags, flights and km. It never shows spending, dates of upcoming trips or places (product owner, 2026-12-07).

### 5.9 Analytics

`trip_created`, `trip_marked_visited`, `flight_added`, `expense_added`, `ics_downloaded`: counts only. They carry no dates, countries, airports, amounts or currencies.

### 5.10 Layout and accessibility

- As before: no fixed sizes and no sideways scroll; every text in TR and EN; tokens only (ADR 0024).
- Forms work with the keyboard.
- The countdown and totals are text, not color.

## 6. Decided (2026-12-07)

1. The status comes from the dates, not a field to keep in sync.
2. Stops are countries picked from the list, with an optional free-text place ("Kyoto, Nara") until cities (Phase 5). The product owner chose this over country-only stops and over pulling a city list forward.
3. Marking a trip's countries is offered, never automatic.
4. The ECB is the only rates source (free, no account); currencies it does not cover are shown unconverted.
5. The home currency starts as TRY in Turkish and EUR in English, and can be changed.

## 7. Answered

- The yearly recap gets a share card in this phase (§5.8).
- Flights belong to a trip; a one-flight trip is fine. Loose flights are not supported.

## 8. Build order (one step per PR)

1. This spec.
2. Core: trip, stop, flight and expense types, rules and checks; status from dates; countdown; stats; `TripsRepository` (local), with tests.
3. Airport data (OurAirports, ADR 0015): generator with `--check`, search, distance.
4. Seyahatler tab: list, timeline, countdown, trip form and page with stops, "mark as visited" offer.
5. Flights on a trip: airport search, arcs on the trip map, flight stats.
6. Spending: expenses, `/api/rates` with the ECB, home currency setting, totals offline.
7. Takvime ekle (.ics) and the yearly recap with its share card.

## 9. Out of scope

- The AI trip plan (ADR 0026).
- Automatic flight data and boarding-pass scans.
- Cities (Phase 5).
- Sharing trips; syncing (Phase 4).

## 10. Acceptance criteria

- A trip with three stops, two flights and five expenses in three currencies can be created, edited and deleted (with undo) on a phone and a desktop, and it stays after a reload.
- Upcoming trips show a countdown, and past trips are grouped by year with a recap.
- With the network off, everything works and totals use the last saved rates, with their date shown.
- No trip date, amount or country appears in any link, card, preview or analytics event.
- Lint, tests, build and e2e pass; contrast and keyboard checks pass.
