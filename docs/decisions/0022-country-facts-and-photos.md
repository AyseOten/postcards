# 0022 – Country facts and photos from Wikidata and Wikimedia Commons

- **Status:** proposed
- **Date:** 2026-12-07

## Context

The product owner found the country page empty: "there should be a photo and at least a little information". The data must be free, need no account or running cost, and be usable in a product that may have paid features later (ADR 0014).

## Decision

1. **Facts from Wikidata (CC0).**
   - Shown: capital, population, currency, driving side and calling code. These are useful when planning a trip, stable, and well kept in Wikidata.
   - **Official languages are left out.** Wikidata mixes national, regional and minority languages; the United States, for example, would show Spanish, Carolinian and Chamorro.
   - **No capital for Israel and Palestine.** Their capitals are disputed between states, and the app stays neutral, as with Northern Cyprus and Kosovo (ADR 0005).
2. **One photo per country from Wikimedia Commons.**
   - The Wikivoyage banner (property P948) comes first: a wide travel photo chosen by Wikivoyage editors. When it is missing, or its licence is not on the list, the main image (P18) is used.
   - Only CC0, public domain, CC BY and CC BY-SA photos are kept. GFDL-only and Free Art License photos are skipped: their terms are harder to follow on a small credit line.
   - **Credit:** each photo shows "Fotoğraf: author · licence" on the image, linked to its Commons page, which has the full licence. That meets the attribution terms of CC BY and CC BY-SA, because we show the photo unchanged.
   - **Hosting:** the 1280 px copy is loaded from Wikimedia's servers (`thumb.wikimedia.org`), so no images are stored in the repo. Plain `<img>`: `next/image` optimisation would count against Vercel's paid image quota. The viewer's browser contacts Wikimedia, like any linked image; no user data is sent.
3. **Generated, checked-in file**, as for countries and the map (ADR 0002, 0006):
   - `pnpm --filter @postcards/core generate:facts` writes `src/countries/facts.generated.ts` with the source date.
   - The script needs the network, so tests do not run it. They check the file instead: every markable place has an entry, photos are free and credited, and the numbers and codes have the right shape.
   - The script sends a generic client name (`postcards-data-script/1.0`), as Wikimedia asks, and no personal details.
4. **Server only.** The table is about 100 KB. It is imported through `@postcards/core/facts` by the country page's server component, and only the opened country's facts reach the browser.

## Consequences

- Facts can be refreshed with one command; the diff is reviewed like any data change.
- A photo can disappear or change on Commons. The page then shows a broken image area until the next refresh; the credit still links to the file page.
- Turkish labels come from Wikidata and fall back to English.
