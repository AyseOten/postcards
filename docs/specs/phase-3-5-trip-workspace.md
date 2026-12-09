# Spec: Postcards Phase 3.5 – Trip workspace (preparation, reservations, documents, weather, local time)

- **Status:** scope approved by the product owner (2026-12-09); designs come from Stitch. Answers in §6.
- **Builds on:** Phase 3 spec (trips, stops, flights, spending, .ics). Read `ARCHITECTURE.md` §13 (privacy) and ADR 0026 (device first) first.
- **Not a new tab or menu:** everything lives on the existing trip page as new cards.

## 1. Problem

Before a trip, people juggle a to-do list, hotel confirmations, PDF tickets and the weather in four apps. The trip page already has the route, flights and spending, but nothing to get ready with, and nothing about where to sleep.

## 2. Goal

The trip page also becomes the place to get ready:
- a preparation checklist;
- hotels and other reservations;
- the tickets and PDFs for the trip, kept on the device;
- the weather and local time at the destination.

Success (analytics):
- at least half of upcoming trips with dates use the checklist;
- at least a quarter add a reservation.

## 3. Users

The same travellers, now before and during a trip, often on a phone and sometimes offline.

## 4. Data

| Where | What |
|---|---|
| `Trip` (existing, synced in Phase 4) | gains `checklist` and `reservations`; flights gain optional fields |
| IndexedDB on the device (new) | document files, linked to a trip by id; **never synced or uploaded** |
| `postcards.weather.v1` (cache) | the last forecast per place, with its time |

- **Checklist item:** text (up to 80 characters), done, an optional due date, an optional note (up to 200), a category (Belgeler, Ulaşım, Para ve iletişim, Diğer). Up to 60 per trip.
- **Reservation:**
  - a kind (Otel, Araç kiralama, Tren/otobüs, Aktivite, Diğer) and a name;
  - optional fields: the stop it belongs to, address, check-in and check-out dates and times, confirmation number, cancellation deadline, a short note;
  - up to 40 per trip.
  - Hotels belong to a stop, so they are not a second list of places.
- **Flight (new optional fields):** airline, departure and arrival time (local), terminal, gate.
- **Document:**
  - the file (PDF, JPG, PNG or HEIC, up to 10 MB), its name, its size and when it was added;
  - an optional link to a reservation or flight;
  - up to 30 per trip and 200 MB on the device.
- **Moving data:** existing trips load with an empty checklist and no reservations. The Phase 4 sync carries the new fields, with a migration and tests. Documents stay out of sync.

## 5. Features

### 5.1 Layout

- **New cards** on the existing trip page:
  - "Hazırlık" and "Hava ve saat" at the top while the trip is upcoming or ongoing;
  - "Rezervasyonlar" next to "Rota";
  - "Belgeler" under the reservations.
- **A past trip** hides Hazırlık and Hava ve saat; its reservations and documents stay.
- **Phones:** one column, with the same order as the cards.
- **No tabs.** Each card shows the first few items and opens to show the rest.

### 5.2 Hazırlık (checklist)

- **"Önerilen listeyi ekle":** a suggested list, editable after it is added:
  - Pasaport geçerliliği
  - Vize
  - Seyahat sigortası
  - Biletler
  - Konaklama
  - Havalimanı ulaşımı
  - Para birimi / kart
  - SIM / eSIM
  - Önemli adresler
  - Acil durum numaraları
- **The user can:**
  - add their own items;
  - tick them;
  - give a due date and a note;
  - delete an item, with undo.
- **Progress:** "7/10 hazır".
- **"Önceki seyahatten kopyala":** copies the items of another trip, unticked.
- **Visa:** the item never claims a visa or passport is valid. For Turkish passports it links to the existing visa note and its official source (only for visitors in Türkiye, as today). Otherwise it says "Resmî kaynaktan kontrol et".

### 5.3 Rezervasyonlar

- **Adding by hand:** a short form per kind; only the name is required.
- **Card:**
  - an icon for the kind, the name and the dates;
  - the confirmation number with a copy button;
  - the address opens in the phone's maps app (a `geo:` or maps link, with no maps API);
  - "İptal son tarihi" shown in coral when it is within 3 days.
- **Order:** by check-in date. Reservations and flights also appear in the route timeline, at their dates.
- **Not in v1:** Smart Import. Pasting or uploading a booking does not fill the form.

### 5.4 Belgeler (on the device only)

- **Adding:** "Belge ekle" opens the file picker or the camera. The file is stored in IndexedDB on this device only.
- **Viewing:** documents open in a viewer (PDF in the browser's own viewer, images full screen). They can be downloaded and deleted, with undo.
- **Linking:** a document can be linked to a reservation or a flight, so the hotel voucher sits next to the hotel.
- **Clear notice under the card:** "Belgeler yalnızca bu cihazda saklanır; hesabına yüklenmez ve diğer cihazlarında görünmez."
- **Storage:** used space is shown; adding stops at the limit with a clear message. If the browser asks for permission to keep data, the app asks for persistent storage once.
- **Account deletion and "Bu cihazdaki verileri sil"** also delete documents.

### 5.5 Hava ve saat

- **Weather:** MET Norway Locationforecast (free, commercial use allowed with credit, CC BY 4.0).
  - Used at the trip's next stop, or its first stop, at the country's capital or the stop's place when it has a known location.
  - Shown for the trip's days that fall within the next 9 days: an icon (sun, cloud, rain, snow, storm), the high and low, and the chance of rain.
  - Further out: "Tahmin seyahatten 9 gün önce görünür", plus the country's "En iyi dönem" tip when there is one.
- **Requests:**
  - go through our own `/api/weather` route, which sets the User-Agent MET Norway asks for and caches by place for an hour;
  - the browser keeps the last answer for offline use and does not ask again within an hour;
  - credit line: "Hava: MET Norway".
- **Icons:** our own simple SVG set in the app's line style, not MET's symbols.
- **Local time:**
  - the destination's time now, and the difference ("Tokyo 21:40 · +6 saat");
  - from an IANA time zone per country (the capital's), or per stop for countries with several zones when the place is known;
  - computed in the browser with `Intl`, so it needs no network.

### 5.6 Flights (new fields)

- **Optional:** airline, departure and arrival time (local time of each airport), terminal and gate.
- **Shown** on the flight row. The arrival time also gives the day of arrival.
- **No live status.** A small interface (`FlightStatusProvider`) is left for a later paid provider; nothing calls it now.

### 5.7 Analytics

`checklist_used`, `reservation_added` (kind), `document_added` (type only), `weather_viewed`. No names, numbers or file contents.

### 5.8 Accessibility and performance

- 44 px tap targets, labels on every field, focus moves sensibly, and the copy buttons announce "Kopyalandı".
- **Performance:**
  - The cards' code is part of the trip page only.
  - Documents and weather load when the page asks for them.
  - The trip page bundle grows by no more than about 15 kB (checked in the PR).
- No sideways scroll at 320 px (the responsive e2e test covers the trip page).

## 6. Decided (2026-12-09, product owner)

1. **Scope:** the v1 in this spec. Smart Import, Smart Insights, Google Calendar, live flight tracking, a full budget system, PWA/offline caching and an automatic archive are noted for later (§9).
2. **Documents:** on the device only.
3. **Weather:** MET Norway, with icons.
4. **No new tab or menu.** Travel Replay also starts from the year recap, not a tab.
5. **Light on phones:** nothing new loads until the page or dialog needs it.

## 7. Build order (one step per PR)

1. **Data:** the new fields in `packages/core` (types, checks, limits, migration of old trips), plus sync codecs in `packages/data`, with tests.
2. **Hazırlık:** the card, the suggested list and copying from another trip.
3. **Rezervasyonlar:** the card and the forms, and their place in the route timeline.
4. **Flights:** the new fields.
5. **Belgeler:** an IndexedDB repository in `packages/data` (tested with a fake IndexedDB), then the card, viewer and limits.
6. **Hava ve saat:** time zones in core (tested), then `/api/weather` with its cache and the card with icons.
7. **Finish:** e2e for the whole flow in five browsers, and the responsive check.

## 8. Privacy and stores

- Documents never leave the device. Nothing here is sent to us except the weather request, which carries a place (latitude and longitude), never the trip.
- Weather answers are not linked to a user.
- App Store privacy labels: no new data types collected (documents stay on the device).

## 9. Out of scope (later phases)

- Smart Import (PDF, image or text to reservation) and Smart Insights.
- Google Calendar OAuth. The .ics export already exists.
- Live flight status (a paid API).
- Budgets and receipts.
- PWA offline caching of the app itself.
- Syncing documents.
- Automatic trip archive. The timeline and recap already cover it.

## 10. Acceptance criteria

- An upcoming trip shows Hazırlık, Hava ve saat, Rezervasyonlar and Belgeler; a past trip hides the first two.
- The suggested checklist can be added, edited, ticked and copied to another trip; the progress is right.
- A hotel with a stop, dates, an address and a confirmation number can be added, edited and deleted (with undo), and appears in the route timeline.
- A PDF and a photo can be added, opened, linked to a reservation and deleted. They survive a reload and are not in the sync payload or the data export.
- The weather shows for days within the forecast range, with the MET Norway credit, and a clear message further out. It is not asked for again within an hour.
- Local time and the difference are right for a single-zone country and for a multi-zone one with a known place.
- Nothing scrolls sideways at 320 px, and every control works with a keyboard and a screen reader.
