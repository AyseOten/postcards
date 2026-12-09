# 0022 – Country facts and photos from Wikidata and Wikimedia Commons

- **Status:** proposed
- **Date:** 2026-12-07

## Context

The product owner found the country page empty: "there should be a photo and at least a little information". The data must be free, need no account or running cost, and be usable in a product that may have paid features later (ADR 0014).

## Decision

1. **Facts from Wikidata (CC0).**
   - Shown: capital, population, currency, driving side and calling code. These are useful when planning a trip, stable, and well kept in Wikidata.
   - **Amended 2026-12-07:** only the currency is kept. The product owner wants "Kısaca" to hold what matters before going: the currency and the visa (from the Postcards visa notes), with the tips right under it. The script no longer fetches the other facts, so the "no capital for Israel and Palestine" rule below no longer applies.
   - **Official languages are left out.** Wikidata mixes national, regional and minority languages; the United States, for example, would show Spanish, Carolinian and Chamorro.
   - **No capital for Israel and Palestine.** Their capitals are disputed between states, and the app stays neutral, as with Northern Cyprus and Kosovo (ADR 0005).
2. **One photo per country from Wikimedia Commons.**
   - **Amended 2026-12-07:** the product owner found the 7:1 banner too thin; the photo is now a full-width hero. So the country's main image (P18) comes first, but only when it is a large landscape JPEG (at least 1600 px wide, 1.3:1 to 2.6:1) and its file name does not look like a map, flag, satellite image or stamp. Four main images that are not travel photos are skipped by hand (KM, MM, PE, XK). Otherwise the Wikivoyage banner (P948) is used, cropped less on wide screens. About a third of the countries get a main image; the rest keep their banner.
   - Each photo records its pixel size, so the page can reserve the right space and pick the crop.
   - **Amended again 2026-12-07:** the product owner noticed that a big photo beside the name for some countries and a thin strip for others looked inconsistent. Every country now has the photo across the top in one shape (2:1 on phones, 3:1 from 768 px, 4:1 from 1200 px); banners are cropped a little at the sides.
   - Only CC0, public domain, CC BY and CC BY-SA photos are kept. GFDL-only and Free Art License photos are skipped: their terms are harder to follow on a small credit line.
   - **Credit:** each photo shows "Fotoğraf: author · licence" on the image, linked to its Commons page, which has the full licence. That meets the attribution terms of CC BY and CC BY-SA, because we show the photo unchanged.
   - **Hosting:** a copy up to 1920 px wide is loaded from Wikimedia's servers (`thumb.wikimedia.org`), so no images are stored in the repo. Plain `<img>`: `next/image` optimisation would count against Vercel's paid image quota. The viewer's browser contacts Wikimedia, like any linked image; no user data is sent.
3. **Generated, checked-in file**, as for countries and the map (ADR 0002, 0006):
   - `pnpm --filter @postcards/core generate:facts` writes `src/countries/facts.generated.ts` with the source date.
   - The script needs the network, so tests do not run it. They check the file instead: every markable place has an entry, photos are free and credited, and the numbers and codes have the right shape.
   - The script sends a generic client name (`postcards-data-script/1.0`), as Wikimedia asks, and no personal details.
4. **Server only.** The table is about 100 KB. It is imported through `@postcards/core/facts` by the country page's server component, and only the opened country's facts reach the browser.

## Consequences

- Facts can be refreshed with one command; the diff is reviewed like any data change.
- A photo can disappear or change on Commons. The page then shows a broken image area until the next refresh; the credit still links to the file page.
- Turkish labels come from Wikidata and fall back to English.

## Amendment (2026-12-09): the capital's photo before the banner
132 of 199 countries had fallen back to a thin Wikivoyage banner (about 7:1). Cropped to a 16:10 card, a 438 × 274 px slice was stretched to twice its size, so the cards looked blurred. The generator now tries, in order:
1. the country's main image (P18) when it is a large landscape photo;
2. the capital's main image (P36 → P18) under the same rule;
3. the banner.

Images from space (file names with "from ISS", "astronaut" or "NASA") no longer count as photos. 44 countries still use a banner; popular ones among them get a hand-picked Commons photo next.

## Amendment (2026-12-09): hand-picked Commons photos for popular countries
22 popular countries that still had a banner (or a weak pick) now use a Commons photo chosen by hand. Each is a large landscape photo of a well-known place, and no portraits of people were chosen. The list is `PHOTO_BY_HAND` in the generator, and each photo's licence is still checked. Banners left: 22 (Portugal among them uses its Unsplash photo), mostly smaller countries.
