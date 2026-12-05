# Spec: Postcards Phase 1 – Map & Passport

Read `ARCHITECTURE.md` first. This spec covers Phase 0 (foundation) and Phase 1. Phase 1 is web only and has no sign-up; older documents and code comments call it "v0.1" (ADR 0010).

## 1. Problem

Travelers want a fun, visual way to see where they have been and where they want to go, and to share it. Most travel-map apps ask for sign-up first and stop at coloring a map, so people use them once and forget them.

## 2. Goal

A first-time visitor marks a few countries and sees fun stats, earned stamps and a shareable card within 30 seconds, with no sign-up. Every new country feels like a moment, collections give a reason to come back, and a compare link brings friends in.

## 3. Users

Turkish-speaking travelers aged roughly 20–40 who follow travel accounts on Instagram (e.g. @postcards.fromworld). Most arrive on a phone from an Instagram link, often inside Instagram's own browser (§5.8). UI in Turkish by default, English available. Later rings: people who travel within Türkiye (81 provinces, Phase 2) and travelers worldwide.

Until launch, Phase 1 is shared only with a small test group, not announced on Instagram (ADR 0010).

## 4. Phase 0 – Foundation

- [ ] pnpm + Turborepo monorepo with `apps/web`, `packages/core`, `packages/data`, `packages/tokens`, `packages/i18n` (see `ARCHITECTURE.md` §8).
- [ ] TypeScript strict, ESLint, Jest in every package; `pnpm lint`, `pnpm test`, `pnpm build` at the root.
- [ ] GitHub Actions: lint, test and build on every pull request.
- [ ] Country reference data in `packages/core`: ISO alpha-2 code, Turkish and English name, continent, regions (e.g. Mediterranean, Balkans, Scandinavia). Source the list from a maintained dataset and document the source.
- [ ] Map geometry from `world-atlas` (countries-110m) with numeric → alpha-2 mapping, projected with d3-geo in `packages/core`.

## 5. Phase 1 – Features

### 5.1 World map
- The Map tab (§5.13) opens on the world map. Phase 1 has the **painted view** only (countries filled with their status color); the pin view comes with cities in Phase 2 (`ARCHITECTURE.md` §3).
- SVG world map. Tap a country → a small panel to choose **Gittim** (visited), **Yaşadım** (lived) or **Gitmek istiyorum** (wishlist), or remove.
- Each status has its own color; a legend shows them.
- Keyboard accessible: regions focusable, Enter opens the panel.
- Zoom in/out and reset.

### 5.2 Country detail
- Opens from the map or the list: country name, status, optional first visit year, optional short note (max 280 characters).
- Shows the earned stamp for visited/lived countries, and a "Schengen ülkesi" label for Schengen members.

### 5.3 Search and country list
- **Search** above the map with suggestions (names in the current language and in English, case- and accent-insensitive) to add countries that are hard to tap. Choosing a result opens the country card.
- **Country list under the map:** a panel that can be expanded. Filters: Tümü · Gittiklerim · Yaşadıklarım · Gitmek istediklerim, with counts. Grouped by continent, sorted with the current language's collation. Each row shows the status and opens the country card; a marked country can be removed from the list.
- The list and the map always show the same marks. In Phase 2 a country row expands to show its cities.

### 5.4 Travel stats
- Countries visited (visited + lived), percentage of the world (out of 198: the 193 UN members, Vatican, Palestine, Kosovo, Taiwan and Northern Cyprus; see `docs/decisions/0005-cyprus-and-de-facto-states.md`), continents visited (out of 7; Antarctica can be marked as a special region).
- Most visited continent, first trip (earliest first visit year), latest country added, countries lived in, wishlist size.
- Traveler title: 0 "Yola çıkmaya hazır", 1–4 "Hafta Sonu Kâşifi", 5–14 "Pasaport Koleksiyoncusu", 15–29 "Sınır Avcısı", 30–49 "Dünya Gezgini", 50+ "Efsane Göçebe".

### 5.5 Digital passport
- A stamp for every visited or lived country.
- Collections with progress: first 5, 10, 25, 50 countries; every continent; regions (Mediterranean, Balkans, Scandinavia & Nordics, Southeast Asia, South America); **Schengen** (e.g. "Schengen'in %62'sini gezdin (18/29)").
- The Schengen list is fixed in `packages/core` with its source (European Commission) and the date it was checked: the 29 members as of 2026-12-04 (25 EU countries plus Iceland, Liechtenstein, Norway and Switzerland). Monaco, San Marino and Vatican have open borders but are not members and are not in the collection.
- Rare stamps: see §5.11. Completing a collection is celebrated (§5.10).
- Stamps and collections are computed from marks (`getStamps`, `getCollections`); nothing extra is stored.

### 5.6 Share card
- 1080×1350 PNG (Instagram post) and 1080×1920 PNG (story): title, country count, world percentage, continents, top stamps, brand line "postcardsfrom.world".
- Download button; long-press works on mobile.

### 5.7 Persistence
- `LocalMarksRepository` using localStorage key `postcards.marks.v1`.
- All storage access wrapped in try/catch; the app works for the session if storage is unavailable.

### 5.8 First visit
- If nothing is stored, show sample marks with a notice and a "Örnekleri temizle" button. The first real action replaces the samples.
- **Instagram's in-app browser.** A link opened in Instagram opens in Instagram's own browser. Its storage is separate from Safari and Chrome and can be cleared by Instagram, so marks made there may not appear in the real browser and can be lost. Detect the in-app browser (Instagram and Facebook user agents) and:
  - **Android:** open the same page in Chrome automatically (an `intent://` link with a fallback URL, so a phone without Chrome stays on the page).
  - **iPhone:** iOS gives no reliable way to leave the in-app browser automatically. Show a dismissible strip at the top: "İşaretlerin kaybolmasın: ⋯ menüsünden 'Tarayıcıda aç'".
  - In a normal browser, nothing is shown.

### 5.9 Analytics
- Events: `country_marked` (status), `collection_completed`, `card_downloaded`, `compare_created`, `compare_opened`, `compare_answered`, `return_visit`, `in_app_browser` (platform). Behind a small `track()` wrapper so the provider can change.

### 5.10 Celebration and loading animations
Marking a place should feel like a moment, not like coloring a map. Even waiting is part of the brand.

| Moment | What happens |
| --- | --- |
| New country (visited or lived) | The stamp drops onto the country and lands; the color spreads from it. Then a "24. ülke!" moment with a share button (the card from §5.6). |
| New continent | The map zooms to the continent, confetti, "5. kıta açıldı". |
| Collection completed | Full-screen celebration with the collection badge and a share button. |
| Title up | "Sınır Avcısı oldun!" screen with a share button. |
| Rare stamp (§5.11) | A special, shiny version of the stamp. |

**Loading and empty states:** no plain spinner. Shaped animations instead: a plane moving along a dashed line, a stamp being pressed, a turning globe, a postcard being written. Empty screens get a small illustration. Loading animations never hide slowness; the app must stay fast.

Rules:
- Celebrations are triggered by the user's own action (marking), computed by comparing stats, stamps and collections before and after it. Loading the page, sample marks (§5.8) and removing a mark never celebrate.
- Confetti only for a new continent, a completed collection and a title up. Never for every country.
- Animations take 1–2 seconds; a tap or Escape skips them. Focus returns to where it was.
- With "reduce motion" (`prefers-reduced-motion`), no movement: a simple fade.
- The result is also announced in text for screen readers (e.g. "Japonya · 24. ülke").
- No vibration on the web; haptics come with the mobile app (Phase 4).
- Animations are code-based (CSS/SVG) in Phase 1, with no animation library.
- Animation references go to `docs/design/celebration/`.

### 5.11 Rare stamps
- Some countries are hard to reach. Their stamp is rare: a shiny version in the passport and the celebration, with the text "Az gezginin ulaştığı bir ülke".
- Phase 1 has no user data, so rarity comes from a fixed list in `packages/core`: countries with few international tourist arrivals per year, from an open dataset (World Bank indicator ST.INT.ARVL, CC BY 4.0). The threshold, the data year and hand-added countries without data are recorded in an ADR when this is built.
- Rarity is part of the computed stamp (`Stamp.rare`); nothing extra is stored.
- Real counts ("few Postcards users have this stamp") need accounts and come later.

### 5.12 Compare with a friend
No account needed; it lives in the Friends tab (§5.13).
1. The user taps "Arkadaşınla karşılaştır", enters a nickname (max 20 characters), and gets a link.
2. The friend opens it: "Ayşe 23 ülke gezdi. Sen kaç tane?" and marks their own countries.
3. The result is one colored map with four groups: both of you visited · only you · only them · both want to go. The last group is highlighted: "Birlikte gidebileceğiniz 4 ülke".
4. The friend can send a "Cevap ver" link back, made the same way from their own marks.

Rules:
- **Privacy:** the link carries only a format version, the nickname, the codes of visited and lived countries and the codes of wishlist countries (cities from Phase 2). Never notes, years, dates, trips or anything else.
- The data is in the query string, e.g. `/compare?v=1&n=Ayşe&c=TR,JP,PE&w=IS,NO`, so WhatsApp and Instagram can show a preview with the nickname and the count (`/api/og/compare`). The user is told before sharing that the link shows their countries to anyone who has it. This link has no server copy, so it cannot be revoked; it carries no personal data beyond the nickname (`ARCHITECTURE.md` §13).
- `v` lets cities be added later without breaking old links. Unknown codes are ignored; a broken link shows a friendly message, not an error.
- The comparison is a pure function in `packages/core`.
- Opening a compare link never changes the friend's own marks until they mark something themselves.

### 5.13 Navigation: five tabs
- Five tabs: **Harita · Seyahatler · Keşfet · Arkadaşlar · Pasaport** (`ARCHITECTURE.md` §3). Bottom navigation on narrow screens, top navigation on wide screens; one component, no device-specific code.
- Tabs not built yet (Seyahatler, Keşfet, and parts of Arkadaşlar and Pasaport) show a friendly "coming soon" screen with a small illustration and one sentence about what is coming.
- Each tab has its own URL, so the browser back button and shared links work. The current tab is marked for screen readers (`aria-current="page"`).

### 5.14 Languages
- Turkish and English in Phase 1. The language is detected from the browser on the first visit and saved when the user changes it (`PreferencesRepository`).
- A language switch is always reachable (top navigation on wide screens, Pasaport → Ayarlar on narrow screens).
- The page sets `lang` and `dir`. Styles use logical properties (`inline-start`/`inline-end`) so a right-to-left language can be added later without layout changes.
- Country names, numbers and dates follow the current language (`Intl`).

### 5.15 App identity
- The name is not final. The app name, short name, domain, social handle and logo paths come from one module (`packages/core/src/brand`) and from i18n. No component hard-codes them; a test fails if the name appears in a component.

### 5.16 Layout and accessibility
- No fixed device sizes: screens adapt to the window width (small phones, foldables, tablets, desktop). Wide screens may use two columns.
- Tap targets at least 44×44 px; visible focus; color is never the only signal; WCAG AA contrast (token report).

## 6. Out of scope for Phase 1

| Not in Phase 1 | Phase |
| --- | --- |
| Cities and pin view, places (museums, UNESCO sites), 81 provinces collection, markable territories | 2 |
| Trips, routes, flights, timeline, calendar, countdown, yearly recap | 3 |
| Sign-in and sync, postcards and photos, Explore and lists, list share links, following and comments | 4 |
| Mobile app, push notifications, haptics, location welcome, widget | 5 |
| Curated content, email, store pages | 6 |
| Paid features, province painting, automatic flight data, groups and rankings | After launch |

See `ARCHITECTURE.md` §2.

## 7. Acceptance criteria

- [ ] Marking a country updates the map color, stats, title, stamps and collections immediately.
- [ ] The countries colored on the map always match the lists.
- [ ] Searching "japonya", "Japan" or "JAPONYA" finds Japonya.
- [ ] Reloading keeps all marks, years and notes.
- [ ] With storage blocked, the app still works for the session.
- [ ] Completing "first 5 countries" shows the celebration once; reloading the page does not show it again.
- [ ] Marking a new country plays the stamp animation in 1–2 seconds and a tap skips it; with reduced motion there is no movement.
- [ ] Confetti appears for a new continent, a completed collection and a title up, and for nothing else.
- [ ] Removing a mark or loading sample marks never celebrates.
- [ ] The Schengen collection counts 29 members and shows progress like "18/29".
- [ ] A rare country's stamp shows the rare version; the rare list has its source and date in `packages/core`.
- [ ] A test checks that a compare link contains only the version, the nickname and country codes: no notes, years or dates.
- [ ] Opening a compare link shows the four groups on one map, highlights "both want to go", and does not change the friend's marks.
- [ ] A broken or old-format compare link shows a friendly message.
- [ ] The compare link shows a preview with the nickname and count in WhatsApp.
- [ ] All five tabs are reachable on a 360px phone and on desktop; unbuilt tabs show the "coming soon" screen.
- [ ] The first visit picks Turkish or English from the browser; switching language changes every string and is remembered.
- [ ] The app name appears only in the brand module and i18n.
- [ ] Country list filters and the map always agree.
- [ ] In Instagram's in-app browser on Android the page reopens in Chrome; on iPhone the "Tarayıcıda aç" strip shows and can be dismissed; in a normal browser nothing shows.
- [ ] The downloaded card is 1080×1350 and shows current numbers.
- [ ] Works at 360px width with no horizontal scroll; light and dark mode.
- [ ] Lighthouse (mobile): Performance ≥ 90, Accessibility ≥ 90.
- [ ] Unit tests cover every function in `packages/core` and `LocalMarksRepository`.
- [ ] CI passes on the pull request.
