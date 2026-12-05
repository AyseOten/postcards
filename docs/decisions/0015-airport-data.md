# 0015 – Airport data from OurAirports

- **Status:** accepted
- **Date:** 2026-12-05

## Context

Trips (Phase 3) include flights that the user enters by hand: departure and arrival airport, date and an optional flight number. The app needs an airport list that can be searched by code, airport name and city, with coordinates for drawing arcs and computing distances. It must be free, openly licensed and usable offline.

## Decision

1. **Source: OurAirports** (`https://ourairports.com/data/`, `airports.csv`).
   - **Licence:** the OurAirports data page says all data is released to the **public domain**, with no guarantee of accuracy. Attribution is appreciated but not required. Checked on 2026-12-05.
   - We still credit OurAirports in the README and on an "about the data" page.
2. **Identity: IATA code** (e.g. `IST`, `SAW`). Flights store IATA codes, never airport names, like ISO codes for countries.
3. **Which airports.** Rows with an IATA code and type `large_airport` or `medium_airport`, plus scheduled-service small airports. Closed airports, heliports and seaplane bases are left out.
4. **Generated, checked-in data.** As with countries and the map (ADR 0002, ADR 0006):
   - A script generates a compact file: IATA, name, city, country code and coordinates.
   - A `--check` mode in the tests makes sure the file matches the script.
   - The source date is written into the file.
   - The airport's country code is checked against our country list. Airports in territories keep the territory's code.
5. **Search** works on code, airport name and city, case- and accent-insensitive.
6. **Distance** is great-circle distance between coordinates, a pure function in `packages/core`.

## Alternatives

- **OpenFlights airports.dat:** licensed under the Open Database License, which has share-alike terms, and updated less often.
- **Paid flight APIs** for automatic flight details and delays: running cost; after launch at the earliest.

## Consequences

- No running cost and offline use.
- The data is loaded only on the trips screens, not on the map page.
- IATA codes are sometimes reassigned. A code that disappears from the source stays readable in old flights; a test reports codes that disappeared.
