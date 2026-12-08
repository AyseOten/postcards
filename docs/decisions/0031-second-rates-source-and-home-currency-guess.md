# 0031. A second rates source, and the home currency from the visitor's country

Date: 2026-12-08 · Status: accepted

## Context
Trip spending converts every expense into the home currency with the ECB's daily reference rates (Phase 3 spec §5.6, ADR 0027). The ECB publishes about 30 currencies. A Maldives trip in rufiyaa (MVR) therefore showed a total of ₺0,00. The product owner asked that totals always be in the home currency.

The home currency also started as TRY in Turkish and EUR in English until the user picked one. The product owner asked that it follow the visitor's location from the start.

## Decision
- **Second rates source:**
  - Fawaz Ahmed's *exchange-api*: about 300 currencies against the euro, updated daily, CC0 licence, no key and no account.
  - Fetched from jsDelivr, with its Cloudflare Pages mirror as a backup.
  - `/api/rates` fetches both sources at once and merges them with `mergeRates` (core): **the ECB rate wins** wherever both exist, and the date stays the ECB's.
  - With only one source answering, that one is used; with none, the route fails as before and the saved rates stay.
  - Only three-letter codes are read, so crypto and metal entries in the file are skipped.
- **Home currency guess:**
  - `/api/home-currency` answers with the currency of the country Vercel derives from the visitor's IP (`x-vercel-ip-country`), using the country facts.
  - It needs no location permission. Nothing is stored or logged, and the answer is `private, no-store`, never cached.
  - `/api/rates` stays shared and cacheable.
  - The guess is used only while the user has not chosen a currency in Ayarlar, and it is never saved. Without a guess (local runs, an unknown country), the old default stays.

## Consequences
- Totals convert for nearly every currency. A currency missing from both sources still shows in its own currency beside the total (#122).
- The second source is a volunteer project; if it stops, the ECB alone keeps working.
- A traveller abroad sees the local currency on a first visit until they choose their own; the choice is one tap in Ayarlar.
