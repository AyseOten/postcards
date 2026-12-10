# Spec: Postcards Phase 1 – Map & Passport

> Done. This was `SPEC.md` until 2026-12-06; the current spec is `SPEC.md` (Phase 2). Code comments that cite `SPEC.md §…` from before that date mean this file.

Read `ARCHITECTURE.md` first. This spec covers Phase 0 (foundation) and Phase 1. Phase 1 is web only and has no sign-up; older documents and code comments call it "v0.1" (ADR 0010).

## 1. Problem

Travelers want a fun, visual way to see where they have been and where they want to go, and to share it. Most travel-map apps ask for sign-up first and stop at coloring a map, so people use them once and forget them.

## 2. Goal

A first-time visitor marks a few countries and sees fun stats, earned stamps and a shareable card within 30 seconds, with no sign-up. Every new country feels like a moment, collections give a reason to come back, and a compare link brings friends in.

## 3. Users

Turkish-speaking travelers aged roughly 20–40 who follow travel accounts on Instagram (e.g. @postcards.fromworld). Most arrive on a phone from an Instagram link, often inside Instagram's own browser (§5.8). UI in Turkish by default, English available. Later rings: people who travel within Türkiye (81 provinces, Phase 5) and travelers worldwide.

Until launch, Phase 1 is shared only with a small test group, not announced on Instagram (ADR 0010).

## 4. Phase 0 – Foundation

- [ ] pnpm + Turborepo monorepo with `apps/web`, `packages/core`, `packages/data`, `packages/tokens`, `packages/i18n` (see `ARCHITECTURE.md` §8).
- [ ] TypeScript strict, ESLint, Jest in every package; `pnpm lint`, `pnpm test`, `pnpm build` at the root.
- [ ] GitHub Actions: lint, test and build on every pull request.
- [ ] Country reference data in `packages/core`: ISO alpha-2 code, Turkish and English name, continent, regions (e.g. Mediterranean, Balkans, Scandinavia). Source the list from a maintained dataset and document the source.
- [ ] Map geometry from `world-atlas` (countries-110m) with numeric → alpha-2 mapping, projected with d3-geo in `packages/core`.

## 5. Phase 1 – Features

### 5.1 World map
The Map tab (§5.13) opens on the world map. Phase 1 has the **painted view** only (countries filled with their status color); the pin view comes with cities in Phase 5 (`ARCHITECTURE.md` §3).

**Size.**
- Wide screens (768px+): the map box has the world's shape (about 1000 × 540), so the whole world fits with no empty bands and nothing cut off. From 1024px it sits on the left; search and the country list are in a column on the right.
- Narrow screens: the box is shaped like 70% of the world's width (about 4:3), so the start view fills it with Türkiye in the middle and the map can be dragged sideways at once; the country list follows below it (§5.3).
- The map keeps its proportions and is never stretched.
- The map looks like an atlas: the globe's outline is filled with a sea color and crossed by a faint 10° grid; outside the globe is paper.

**Flat map and globe.**
- A "Düz | Küre" switch in the map's top corner. The globe shows the same places, colors and legend, and works the same way: a tap, a long press or a right click opens the status menu, and every change can be undone (ADR 0017).
- Globe: drag turns it, the wheel, a pinch or + / − zoom (1×–6×), and "Başa dön" turns it back to Türkiye. Only the side facing the viewer is drawn; small countries are dots.
- The globe spins in from the west to Türkiye when opened (no spin with reduced motion). Its code and data load only when it is opened.
- The choice (Düz or Küre) is remembered for the next visit (`PreferencesRepository`).

**Zoom and pan (only the map, never the page).**
- \+ / − and a "Başa dön" (⌂) button in a corner of the map. "Başa dön" returns to the start view (the whole world on wide screens, Türkiye in the middle on phones) and is disabled while that view is shown.
- The cursor shows "grab" only when part of the world is out of view, i.e. when dragging does something.
- Phone: two-finger pinch zooms the map; one finger drags it when zoomed in. The page itself does not zoom.
- Mouse: the wheel zooms around the pointer; dragging pans.
- Zoom range 1× (whole world) to 8×; panning stops at the edges of the world.
- Small countries' dots and outlines stay the same size on screen while zooming.

**Marking.**
| Action | Result |
| --- | --- |
| Tap or click an **unmarked** country | The menu opens next to the pointer with **nothing selected** (decided 2026-12-06 after the first phone test: marking on the first tap caused accidental marks). Choosing a status marks the country and closes the menu; a toast shows "Japonya · Gittim · Geri al" for 5 seconds. A tap outside closes the menu and marks nothing. |
| Tap or click a **marked** country | A small menu opens next to the pointer or finger: ✓ Gittim · ⌂ Yaşadım · ☆ İstiyorum, with the current status selected. Tapping another status changes it; tapping the selected one removes the mark. |
| **Long-press** (touch) or **right-click** (mouse) on any country | The same menu opens directly, e.g. to add a country to the wishlist without marking it visited first. |
| "Değiştir" in the toast | Opens the same menu for that country. |
| Drag or pinch | Never marks. A tap counts only if the pointer moved less than about 8 px. |
| Escape, or a tap outside the menu | Closes the menu without changing anything. A tap on the map that closes the menu does not also mark the country under it. |

- Every change shows the undo toast; undo restores the earlier mark with its year and note. The timer pauses while the toast is hovered or focused.
- The menu stays fully on screen (it flips to the other side near an edge) and never covers the tapped country's centre.
- The status card under the map (from #22) is removed; the country detail (§5.2) opens from a "Detay" link in the menu.
- Territories and disputed areas: a tap shows the short note ("Grönland · Danimarka toprağı · işaretlenemez"); no menu.

**Colors, legend and accessibility.**
- Status colors (ADR 0018): **Gittim** coral (the strongest), **Yaşadım** deep teal, **İstiyorum** light sand. Each has its own outline; small islands and countries get a thinner one. A compact legend in the map's bottom corner shows the colors (the counts are in the list filters).
- **"Sadece gördüklerim"** (renamed from "Sadece gezdiklerim" on 2026-12-10, product owner) switch under the map: when on, the map (flat and globe) paints only Gittim and Yaşadım, **both in Gittim's color**, and the legend shows a single "Gördüklerim" item. The list and the numbers do not change. The list's status filter (Gittim / Yaşadım / İstiyorum) also filters the map and its legend (2026-12-10, product owner). It is off when the page opens.
- Under the map, a **"Bu yıl"** card shows the countries first visited this calendar year, by the **first-visit year** entered in the detail (§5.2), or, when no year was entered, by the year the country was marked (the same year its passport stamp shows), as flags and a count. If some were counted by the year marked, a short note says so and where to change the year. Wishlist marks are not counted. Return trips come with trips (Phase 3).
- Above the map, a travel summary shows three small cards: countries (with the Gittim/Yaşadım split), share of the world (with a bar) and continents ("4/7", one dot each), each with a pastel icon. "Kartını paylaş" sits under the map, beside "Sadece gezdiklerim", where the "Bir ülkeye tıkla, durumunu seç" hint was; the hint stays while no country is visited yet (2026-12-07, product owner). The numbers bump when they change. (Changed 2026-12-07: the traveler title was dropped here; it is shown in the Passport and the celebrations, §5.4, and repeating it on the map took room.)
- **Country names** appear as the map is zoomed in (asked by a tester, 2026-12-06): none at the start view; a name shows once its country is wide enough on screen for it, so big countries come first and dot countries last. Same text size at every zoom, with a halo so it reads on any color. Names are decorative for screen readers (every place already has its name as an aria-label). No hover tooltips: the labels replace them. The globe follows the same rule; names near its edge are left out.
- A newly marked country pops onto the map, and a round postmark is pressed where the country was tapped, then fades (no animation with reduced motion).
- Zoom feels quick: one wheel notch or a trackpad pinch zooms noticeably, and zooming never re-renders the page.
- **Empty map:** until the first mark, a card on the map says "İlk ülkeni ekle · Gittiğin bir ülkeye tıkla/dokun" with a hopping pin; the legend and the tap hint appear after the first mark.
- Keyboard and screen readers mark countries from the search and the list (§5.3), which offer everything the map does. "/" focuses the search; Escape closes the menu or card.
- The menu is announced with the country name; its buttons have `aria-pressed`; focus moves into the menu when it opens and back when it closes.

### 5.2 Country detail
- Opens from **"Detay ›"** at the bottom of the status menu (map, globe or list) for a marked country. Unmarked countries have no detail yet; choosing a status in the menu marks them.
- A sheet from the bottom on phones and a centred card from 640px. Escape, ×, or a tap on the dimmed page closes it; focus stays inside while it is open and returns afterwards.
- Shows the flag, name, continent and a "Schengen ülkesi" label for Schengen members (`SCHENGEN_MEMBERS` in core, §5.5).
- The three statuses as tiles; tapping the selected one removes the mark and closes the detail.
- **Passport stamp** for visited/lived countries: a tilted frame in the status color with the flag, the name and the first-visit year (or the year it was marked). Wishlist: an empty dashed frame "Gittiğinde damgan burada olacak".
- **First visit year** (visited/lived only): a list from this year back to 1900, or "Seçilmedi". Saved as soon as it is picked.
- **Note** (max 280 characters, an emoji counts as one): a counter "12/280"; saved after a short pause in typing and when the detail closes. Over the limit, the counter turns red, a message explains why and nothing is saved.
  - **Replaced 2026-12-07** by memories on the country page (Phase 2 spec §5.8, ADR 0023). Existing notes become memories; the detail links to them.
- No save button: "Kaydedildi" appears briefly after each save.

### 5.3 Search and country list
- **Search** with suggestions (names in the current language and in English, plus aliases; case- and accent-insensitive) to add countries that are hard to tap. On wide screens it sits above the list in the right column; on narrow screens at the top.
- **Country list:** on narrow screens a "Ülkeler · Listeyi aç" row under the map that opens the list (the numbers are already in the summary above the map); on wide screens always open in the right column.
- Filters in one row: Tümü · Gittim · Yaşadım · İstiyorum, each with its color dot and count.
- Each continent heading has a small progress ring with the number of countries been to, and its progress ("Avrupa 1/47").
  - Filters: Tümü · Gittiklerim · Yaşadıklarım · Gitmek istediklerim, with counts.
  - Continents are collapsible headings with progress ("Avrupa 14/44" and a thin bar); "Tümü" starts with continents closed, a status filter opens the matching ones.
  - Each row: flag, name and three stamp-shaped toggles (✓ ⌂ ☆). One tap marks, a second tap on the same toggle removes; the undo toast covers mistakes. Tapping the name opens the country (§5.2).
- The list and the map always show the same marks. In Phase 5 a country row expands to show its cities.

### 5.4 Travel stats
- Countries visited (visited + lived), percentage of the world (out of 198: the 193 UN members, Vatican, Palestine, Kosovo, Taiwan and Northern Cyprus; see `docs/decisions/0005-cyprus-and-de-facto-states.md`), continents visited (out of 7; Antarctica can be marked as a special region).
- Most visited continent, first trip (earliest first visit year), latest country added, countries lived in, wishlist size.
- Traveler title: 0 "Yola çıkmaya hazır", 1–4 "Hafta Sonu Kâşifi", 5–14 "Pasaport Koleksiyoncusu", 15–29 "Sınır Avcısı", 30–49 "Dünya Gezgini", 50+ "Efsane Göçebe".

### 5.5 Digital passport (Pasaport tab)
The Pasaport tab is where marks turn into a collection: who you are as a traveler, what you have earned and what is next. Everything is computed from marks (`getTravelStats`, `getStamps`, `getCollections`); nothing extra is stored.

**Layout, top to bottom** (phones one column; from 768px two columns: cover and numbers on the start side, stamps and collections on the other; no fixed sizes):
1. **Passport cover.** A card styled like a passport cover:
   - the traveler title as a stamp (§5.4);
   - big numbers for countries, world % and continents;
   - (The earliest first-visit year is shown as "İlk yolculuk" in the numbers below; a Turkish "…'den beri" line needs a suffix that changes with the year, so it is left out.)
2. **Numbers** (§5.4), as small tiles:
   - most visited continent;
   - first trip (year);
   - latest country (with its flag);
   - countries lived in;
   - wishlist size.

   A tile with no data is hidden, not shown empty.
3. **Stamps.**
   - One postage stamp per visited or lived country, drawn only in code (ADR 0025): a perforated rectangular stamp, the country's outline as a one-color line drawing in one of five token inks chosen from its code, wavy lines under it, the name, and a round wavy postmark with the first-visit year (or the country code when there is none) and a small house for "Yaşadım". Rare countries get a thin gold edge. Places drawn as dots show their code.
   - Newest first. A continent filter sits above the grid (Tümü · Afrika · …) with counts.
   - Tapping a stamp opens the country detail.
   - After the Stitch album (2026-12-08): each stamp carries the country's own name on top ("ITALIA", "日本", from the browser's locale data) and a line under it ("Gittim · 2019"); "Pullarım" and "Kilitli" switch between the earned stamps and the countries marked "İstiyorum", shown as faded stamps waiting to be earned.
   - Three stamps across a phone; from 480px the grid fills the width (`auto-fill`, about 7rem wide). The album first shows the newest ten (nine on a phone) and "Tüm damgaları göster (n)" opens the rest, so the collections stay close (product owner, 2026-12-07: "pullar çok büyük, çok scroll"). Stamps stand straight. Tapping one opens the country detail, which shows the same stamp (faded grey before a visit).
   - Empty state: a dashed stamp outline with "İlk damganı haritadan kazan" and a button to the map.
4. **Special stamps.**
   - **Antarctica** earns a **"Kutup Damgası"**: a round, shiny stamp shown on its own row above the country stamps. It does not count as a country (§5.4, ADR 0005), so the country count and world % do not change.
   - Rare country stamps (§5.11) use the same shiny style; until their data ADR exists, only Antarctica is special.
5. **Collections**, as cards with a progress bar and "x/y":
   - first 5, 10, 25 and 50 countries;
   - every continent (7/7, which needs Antarctica);
   - regions: Mediterranean, Balkans, Scandinavia & Nordics, Southeast Asia, South America;
   - **Schengen** (e.g. "Schengen'in %62'sini gezdin (18/29)"), using `SCHENGEN_MEMBERS` (§5.2). The list and its source date live in `packages/core`. Monaco, San Marino and Vatican have open borders but are not members.

   Completed collections come first, with a badge and the completion date. Unfinished ones show what is missing: up to five flags of countries still needed, so the next trip is obvious. Locked ones are not hidden, because they are the reason to come back.
6. **Settings** (language, theme) at the bottom, as today.

**Rules**
- Completing a collection is celebrated once (§5.10). The Pasaport tab only shows the result.
- Screen readers: stamps are a list ("Japonya, 2019"), collections say their progress in text ("Balkanlar, 3/11"), and decorative tilts and shine are hidden from them.
- With reduced motion, the shine and tilt animations are off; tilts stay as static angles.
- Light and dark mode, 360px to desktop, no horizontal scroll.

### 5.6 Share card
- 1080×1350 PNG (Instagram post) and 1080×1920 PNG (story): title, country count, world percentage, continents, top stamps, brand line "postcardsfrom.world".
- Download button; long-press works on mobile.
- Made on the device (canvas), not on a server: the marks never leave the phone and it costs nothing to run (ADR 0014). The map and drawing code load only when the card is opened.
- Shows only been-there places and counts: no notes, years, dates, wishlist or upcoming trips. Newest stamps first (up to 6; "+N" for the rest).
- The story keeps everything between Instagram's top and bottom controls (about 250 px and 340 px).
- Opens from three places: "Kartını paylaş" under the map (always, once a country is visited), the Pasaport tab, and "Paylaş" on a celebration (§5.10). From a celebration the card's heading is the moment ("İlk 5 Ülke tamamlandı", "Yeni unvan", "3. kıta açıldı") instead of "Pasaportum".
- On phones that can share files, "Paylaş" opens the share sheet with the image (Instagram, WhatsApp…). Event: `card_downloaded` (format, download or share).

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

**Loading and empty states:** no plain spinner. Shaped animations instead: a plane moving along a dashed line, a stamp being pressed, a turning globe, a postcard being written. Empty screens get a small illustration. Loading animations never hide slowness; the app must stay fast. Built (2026-12-06): plane between pages, turning globe while the globe loads, stamp while the share card is drawn; each appears only after a short delay so fast loads show nothing (`docs/design/celebration/README.md`).

Rules:
- Celebrations are triggered by the user's own action (marking), computed by comparing stats, stamps and collections before and after it. Loading the page, sample marks (§5.8) and removing a mark never celebrate.
- Confetti only for a new continent, a completed collection and a title up. Never for every country.
- Animations take 1–2 seconds; a tap or Escape skips them. Focus returns to where it was.
- With "reduce motion" (`prefers-reduced-motion`), no movement: a simple fade.
- The result is also announced in text for screen readers (e.g. "Japonya · 24. ülke").
- No vibration on the web; haptics come with the mobile app (Phase 6).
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
- **Privacy:** the link carries only a format version, the nickname, the codes of visited and lived countries and the codes of wishlist countries (cities from Phase 5). Never notes, years, dates, trips or anything else.
- The data is in the query string, e.g. `/compare?v=1&n=Ayşe&c=TR,JP,PE&w=IS,NO`, so WhatsApp and Instagram can show a preview with the nickname and the count (`/api/og/compare`). The user is told before sharing that the link shows their countries to anyone who has it. This link has no server copy, so it cannot be revoked; it carries no personal data beyond the nickname (`ARCHITECTURE.md` §13).
- `v` lets cities be added later without breaking old links. Unknown codes are ignored; a broken link shows a friendly message, not an error.
- Reading a link (decided when building it): `v` must be a whole number ≥ 1, otherwise the link is broken. A newer `v` is still read for the fields this version knows. Codes are case-insensitive, repeats are dropped, and a code in both `c` and `w` counts as been there. The nickname is cleaned (control characters removed, spaces collapsed, cut to 20 characters); an empty nickname is allowed and shown as "Arkadaşın".
- **Side by side** (2026-12-07, product owner: "Ayşe ve sen gibi yan yana"): under the heading, a table with the friend's column and "Sen": countries, share of the world, continents, most visited continent and wishlist count, counted like the map summary (`profileStats`); the side ahead is shown in bold on a soft tint, and "Ortak" gives the countries in common. A link has no lived/visited split, so every place in it counts as visited.
- **The Friends tab** shows "Senin haritan" on top (the same summary as on the map: what the friend will see), then the link form with "Nasıl çalışır?" in three steps.
- Groups: a place one person has been to and the other wants is "only you" / "only them", not "both want to go". Antarctica can be in the groups but is not counted in "23 ülke".
- The comparison is a pure function in `packages/core`.
- Opening a compare link never changes the friend's own marks until they mark something themselves.

### 5.13 Navigation: five tabs
- Five tabs: **Harita · Seyahatler · Keşfet · Arkadaşlar · Pasaport** (`ARCHITECTURE.md` §3). Bottom navigation below 1024px (phones and tablets in portrait), top navigation from 1024px; one component, no device-specific code.
- Tabs not built yet (Seyahatler, Keşfet, and parts of Arkadaşlar and Pasaport) show a friendly "coming soon" screen with a small illustration and one sentence about what is coming.
- Each tab has its own URL, so the browser back button and shared links work. The current tab is marked for screen readers (`aria-current="page"`).

### 5.14 Languages
- Turkish and English in Phase 1. The language is detected from the browser on the first visit and saved when the user changes it (`PreferencesRepository`).
- A language switch is always reachable (top navigation on wide screens, Pasaport → Ayarlar on narrow screens).
- The page sets `lang` and `dir`. Styles use logical properties (`inline-start`/`inline-end`) so a right-to-left language can be added later without layout changes.
- Country names, numbers and dates follow the current language (`Intl`).

### 5.15 App identity
- The name is not final. The app name, short name, domain, social handle and logo paths come from one module (`packages/core/src/brand`) and from i18n. No component hard-codes them; a test fails if the name appears in a component.
- App icon (favicon, home screen, install): the header's postmark in the paper color on terracotta, drawn from the tokens at build time (`apps/web/lib/brand-icon.ts`). The web app can be added to the home screen (web manifest), so people who try it without the store app get an app-like start.

### 5.16 Layout and accessibility
- No fixed device sizes: screens adapt to the window width (small phones, foldables, tablets, desktop). Wide screens may use two columns.
- Tap targets at least 44×44 px; visible focus; color is never the only signal; WCAG AA contrast (token report).

## 6. Out of scope for Phase 1

| Not in Phase 1 | Phase |
| --- | --- |
| Country pages, ratings, lists, routes and list share links, tips | 2 |
| Trips, routes, flights, timeline, calendar, countdown, yearly recap | 3 |
| Sign-in and sync, postcards and photos, community ratings, following and comments | 4 |
| Cities and pin view, places (museums, UNESCO sites), 81 provinces collection, markable territories | 5 |
| Mobile app, push notifications, haptics, location welcome, widget | 6 |
| Curated content, email, store pages | 7 |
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
- [ ] Tapping a country opens the status menu next to the pointer (nothing selected if unmarked); choosing a status marks it and shows the undo toast; a tap outside marks nothing.
- [ ] Long-press and right-click open the status menu on any country; dragging or pinching never marks.
- [ ] Pinch and wheel zoom only the map (1×–8×), never the page; + / − / reset buttons work; the map fills the height on wide screens and about half the screen on phones.
- [ ] Every country can be marked, changed and removed from the list with the keyboard and a screen reader alone.
- [ ] In Instagram's in-app browser on Android the page reopens in Chrome; on iPhone the "Tarayıcıda aç" strip shows and can be dismissed; in a normal browser nothing shows.
- [ ] The downloaded card is 1080×1350 and shows current numbers.
- [ ] Works at 360px width with no horizontal scroll; light and dark mode.
- [ ] The globe opens over Türkiye; marking a country on it from the menu shows the same mark on the flat map.
- [ ] The Pasaport tab shows one stamp per visited/lived country, newest first, and tapping one opens its detail.
- [ ] Antarctica shows a "Kutup Damgası" but does not change the country count or world %.
- [ ] Collections show progress in text and up to five missing flags; completed ones come first.
- [ ] Lighthouse (mobile): Performance ≥ 90, Accessibility ≥ 90.
- [ ] Unit tests cover every function in `packages/core` and `LocalMarksRepository`.
- [ ] CI passes on the pull request.
