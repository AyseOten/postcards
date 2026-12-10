# Spec: Postcards Phase 2 – Country pages & lists

- **Status:** approved 2026-12-06 (PR #53). Built so far: §5.1, §5.2, §5.3 (PRs #55–#57).
- **Date:** 2026-12-06
- **Older references:** code, tests and documents written before this date cite `SPEC.md §…` for the Phase 1 spec, which now lives in `docs/specs/phase-1-map-and-passport.md`. New code cites "Phase 2 spec §…".
- Read `ARCHITECTURE.md` and ADR 0021 first. Phase 2 is web only, has no sign-up, and keeps all data on the device.

## 1. Problem

The map shows where someone has been, but not what each place was like. Travelers keep that knowledge in scattered places: saved Instagram posts ("Japonya'dan uyguna neler aldım"), notes on their phone, WhatsApp messages to friends who are about to go. When a friend asks "Japonya'dan ne alayım?", the answer is typed again from memory.

## 2. Goal

Every country gets its own page. On it, people:

- rate a country they have been to in nine categories;
- read and keep the things worth knowing before going ("Vatikan'a omuzlar ve dizler kapalı gir");
- write down their memories of a country they have been to, like a diary (§5.8, added 2026-12-07);
- keep their own "what to buy, eat, see, do" lists for it;
- share a list with anyone in one tap, as a link or as an Instagram card.

A friend who opens a shared list can copy it into their own lists, so the list keeps travelling.

Success, measured with analytics (§5.9):

- At least a third of testers who have visited a country rate it.
- At least a third of list creators share a list.
- Shared list links are opened.

## 3. Users

The same people as Phase 1, and the friends they send lists to. The app is global: no feature here is specific to Türkiye, and all text comes from i18n (TR/EN).

## 4. Data

| Data                                       | Stored where                          | Notes                |
| ------------------------------------------ | ------------------------------------- | -------------------- |
| Ratings (`CountryRating`)                  | On the device, `postcards.ratings.v1` | `ARCHITECTURE.md` §9 |
| Lists and items (`TravelList`, `ListItem`) | On the device, `postcards.lists.v1`   | `ARCHITECTURE.md` §9 |
| Memories (`Postcard`, text only)           | On the device, `postcards.postcards.v1` | §5.8, ADR 0023     |
| Curated lists                              | Checked-in content files, TR/EN       | §5.7                 |

Rules:

- Repositories in `packages/data` (`RatingsRepository`, `ListsRepository`, `PostcardsRepository`): validation in one place, every storage access in try/catch, and the app keeps working for the session when storage is blocked (Phase 1 §5.7).
- Pure rules in `packages/core`.
- The first-sign-in upload in Phase 4 covers ratings, lists and memories too.

## 5. Features

### 5.1 Country page

- **Route:** `/[lang]/explore/[code]`, e.g. `/tr/explore/jp`, so it can be linked and the back button works.
- **Ways in:**
  - "Ülke sayfası ›" in the status menu and in the country detail;
  - a tap on a country name in the list;
  - search in the Explore tab (§5.6).
- **Sections, top to bottom:**
  1. **Header:** a photo of the country with its credit, the same shape for every country (ADR 0022), the flag and name, the user's status as a stamp (or the three status toggles when unmarked), the passport stamp from Phase 1 §5.2, **"Kısaca"** and the tips (§5.7a).
     - **"Kısaca"** (changed 2026-12-07 at the product owner's request): only the **currency** (Wikidata) and the **visa for a Turkish passport** in a few words, from the Postcards visa note with its official source. Without a visa note, Turkish readers get "Dışişleri'nden bak ›" (konsolosluk.gov.tr). Capital, population, driving side and calling code were dropped: less useful than visa and tips.
  2. **Senin puanların** (§5.2).
  3. **Listelerin** (§5.3).
  4. **Bilmen gerekenler:** tips before going, inside the header under "Kısaca" (§5.7a).
  5. **Postcards önerileri:** curated lists, only when the country has them (§5.7).
  6. **Anıların:** the user's memories, only for a visited or lived country (§5.8).
- **Layout:** phones show one column in this order: header (with tips), **lists**, ratings, memories (decided 2026-12-06: lists matter most and work before a visit, when ratings are still locked). From 1024px the header spans the page, with the name and statuses beside "Kısaca" and the tips; below it the lists and picks sit on one side and the ratings and memories on the other (2026-12-07). No fixed sizes, no sideways scroll.
- **Unmarked countries** also have a page: lists work, ratings show a short invitation (§5.2).

### 5.2 Ratings

- **Nine categories,** each with a line icon:
  - Alışveriş (`shopping`)
  - Doğa (`nature`)
  - Yemek (`food`)
  - Tarih ve kültür (`culture`)
  - Bütçe dostu (`budget`)
  - Ulaşım kolaylığı (`transport`)
  - Çocukla gezmeye uygun (`kids`): strollers, family rooms, things to do with children
  - Temizlik (`cleanliness`): streets, toilets, hotels
  - Güvenlik (`safety`): how safe it felt, day and night
- **Compact on phones:** the first four categories are open; "5 başlık daha" opens the rest, and stays open once used.
- **Neutral wording:** labels and help texts describe the experience ("Temizlik", "Güvenlik"), never people or nations. Community averages for cleanliness and safety are shown with the same rules as the others (§6), never as a ranking of countries.
- **Score:** 1 to 5, shown as five small stamps; the chosen ones are pressed in the accent color. A tap sets the score; tapping the current score clears it. Every category is optional.
- **Who can rate:** only a country marked Gittim or Yaşadım. For a wishlist or unmarked country, the section says "Gittiğinde puan verebilirsin" and shows the categories greyed out.
- **Saving:** at once, with a small "Kaydedildi" (no save button), as in the country detail.
- **Removing the mark:** the ratings are kept but hidden while the country is not visited or lived. Undo, or marking it again, brings them back. Ratings are removed only when the user clears them.
- **Accessibility:** each category is a radio group named with the category ("Alışveriş, 5 üzerinden 4"); it works with the keyboard; color is never the only signal.
- **Passport ("Favorilerin"):** the best-rated country per category as a tile, e.g. "En iyi alışveriş: Japonya". Ties go to the more recently rated country. A tile without data is hidden.
- **Compare:** not in this phase (§7).

### 5.3 Lists

- **Three kinds, one list of each per country** (plus routes, §5.3a):
  - Alınacaklar (`buy`), e.g. "Shiseido güneş kremi", "Onitsuka Tiger";
  - Yenecekler (`eat`);
  - Gezilecekler (`see`): places to see and things to do in one list, because people cannot tell whether the Alhambra is "to see" or "to do". Named "Görülecek ve yapılacaklar" at first; shortened on 2026-12-07 because it was too long for the list switches.
- **Item fields:**
  - a name (max 80 characters);
  - an optional note (max 140 characters, e.g. "Don Quijote'de daha ucuz");
  - a done tick ("Aldım", "Yedim", "Gittim").
- **Editing:**
  - Add an item with one field and Enter; edit in place.
  - Reorder by dragging, and with buttons for keyboard users.
  - Removing an item shows an undo toast (5 seconds), as for marks. No confirmation dialogs.
- **Limits:** at most 50 items per list. At the limit, the add field explains why it is disabled.
- **Empty list:** a short example in grey ("ör. Shiseido güneş kremi") and, when curated content exists, "Önerilerden ekle".
- **Any country:** lists work for wishlist and unmarked countries too. Lists for an upcoming trip are the main use.
- **"Metinden ekle":** paste any text, for example the caption of an Instagram post you saved ("1. Shiseido güneş kremi 2. Onitsuka Tiger…"), and each line becomes an item.
  - List numbers, bullets and emoji at the start of a line are removed; empty lines and repeats are skipped.
  - A preview shows the items before they are added, with a tick to leave any out.
  - A pure function in `packages/core`. No AI, nothing is sent anywhere.
  - Instagram gives no access to saved posts, so this is the way in for now. "Instagram → Paylaş → Postcards" comes with the mobile app (Phase 6).

### 5.3a Routes

A fourth kind of list for a country: **Rotalar** (`route`), e.g. "Endülüs: Madrid → Granada → Córdoba → Sevilla · 7 gün".

- A country can have several routes, each with its own name ("Endülüs", "Kuzey İspanya"). Every other kind has one list per country.
- **Stops, in order:**
  - a name (max 80 characters; typed freely until city data exists in Phase 5);
  - optional days (1–30), e.g. "Granada · 2 gün";
  - an optional note (max 140 characters), e.g. "Elhamra biletini önceden al".
- The total days are added up and shown next to the name ("4 durak · 7 gün").
- **Shown as a dashed route line** with numbered stamps for the stops, like the loading plane's path, not as a plain list. Reorder works as in other lists.
- At most 15 stops per route.
- **Sharing:** the same link, page, "Listeme ekle" (it copies the whole route) and card as other lists (§5.4, §5.5). The card title is the route name, with the stops on a dashed line.
- **Later:**
  - Phase 3: "Bu rotayla seyahat planla" turns a route into a trip with the same stops.
  - Phase 5: stops link to cities, and the route is drawn on the map.

### 5.4 Sharing a list

- **"Paylaş"** on a list that has at least one item gives a link, the share sheet on phones (WhatsApp, Instagram…), and "Kartı indir" (§5.5).
- **The link carries the list itself:**
  - It holds a format version, the nickname (optional, max 20 characters, as in compare), the country code, the list kind, and the item names and notes.
  - Encoded compactly by a pure function in `packages/core`, e.g. `/l?v=1&d=…`.
  - It is never sent to a server.
- **Never in the link:** done ticks, ratings, other lists, dates, or anything about trips (`ARCHITECTURE.md` §13).
- **Privacy:** before the first share, a note says the link shows this list to anyone who has it and cannot be taken back. Revocable short links come with accounts (Phase 4).
- **Length:** if a list is too long for a safe link (more than about 1,800 characters encoded), the dialog says so and offers the card instead.
- **The shared list page:**
  - It opens on a page like "Ayşe'nin Japonya alınacaklar listesi · 8 madde", read-only.
  - **"Listeme ekle"** copies the items into the viewer's own list for that country and skips items they already have (same name, case- and accent-insensitive). An undo toast follows.
  - Opening the link never changes the viewer's data until they tap that button.
  - A broken link shows a friendly message, not an error (as in Phase 1 §5.12).
- **Link preview** (WhatsApp, Instagram, iMessage):
  - an image with the flag, the country, the list title and the first 5 items;
  - "Ayşe'nin Japonya alınacaklar listesi";
  - not indexed by search engines.

### 5.5 List card

- A 1080×1350 (post) and a 1080×1920 (story) PNG, drawn on the device, like the Phase 1 share card (Phase 1 §5.6).
- **Content:**
  - the flag and the title: "Japonya'dan neler aldım" for a buy list, "Japonya'da ne yenir" for an eat list, the route name for a route ("Endülüs · 7 gün");
  - up to 8 items, numbered, with their short notes;
  - "+N" for the rest;
  - the brand line.
- **Never on the card:** done ticks, ratings or dates.
- Opens from the list's "Paylaş" sheet.

### 5.6 Explore tab

The tab stops being "coming soon":

- **Every country** as a card with its photo (the same one as on its page, a small copy), flag, name and continent, A to Z in the user's language (2026-12-07, product owner: "bütün ülkeler listelensin, resimleri ve adları").
- **Search** filters the cards (any language, aliases); **continent chips** ("Tümü", "Afrika", …) filter them too. Search and chips stay at the top while the cards scroll.
- **"Listelerim":** every country that has a list or ratings, newest first, with item counts. Shown only when there is one; the cards replace the old "start with" suggestions.
- A few wide banners have their subject far from the middle; a hand-checked focus point keeps it in the crop (`PHOTO_FOCUS`).

### 5.7 Curated lists ("Postcards önerileri")

- Hand-written lists for chosen countries, starting with about 5 (e.g. Japonya, Güney Kore, İtalya, ABD, BAE). The content comes from the product owner and is reviewed in its PR.
- **Storage:** content files in the repo, TR and EN, each with a "last checked" month.
- **Showing:** a curated list shows its month: "Aralık 2026'da kontrol edildi".
- **Prices:** no exact prices. Relative claims only ("Türkiye'den genelde ucuz"), because prices and exchange rates change.
- "Ekle" on an item copies it into the user's own list. "Hepsini ekle" copies the whole list.
- Countries without curated content simply do not show this section.

### 5.7a Things to know ("Bilmen gerekenler")

Short, practical tips for before and during the visit, e.g.:

- "Vatikan'a omuzlar ve dizler kapalı gir; şort ve askılı ile alınmıyorsun."
- "Elhamra biletleri haftalar önce tükeniyor, önceden al."
- "Japonya'da bahşiş verilmez."
- "Dubai'de Ramazan'da gündüz sokakta yemek içmek yasak."

Tips:

- **Postcards tips:** written by the product owner, like curated lists (§5.7), stored in the repo in TR and EN.
  - Each tip has a "last checked" month.
  - Each tip has a topic with a line icon: Vize, **Ne zaman gidilir**, **Kurallar ve cezalar** (e.g. Singapore's chewing gum ban; both added 2026-12-07), Kıyafet, Biletler, Para ve bahşiş, Ulaşım, Gelenekler. Seasons and rules come first.
  - A visa note also has a few-word summary for "Kısaca"; it is shown there, not again in the tips.
  - Rules and laws are worded carefully and link to an official source where one exists. Never presented as legal advice.
- **Visa notes, Turkish passports only:** a "Vize" tip where it matters, e.g. "Türk pasaportuyla Schengen vizesi gerekir. Önceki vizelerini kurallara uygun kullandıysan daha uzun süreli vize alabilirsin (kademeli vize)." Each with the official source and the checked month. Figures such as approval rates appear only with an official source. A visa line for every passport is not planned (§9).
- **The user's own tips** go as notes on their list items ("Elhamra" with "biletini önceden al"), not in a separate list. (Until 2026-12-07 this said "in the country note"; that note became a memory, §5.8.)
- **First:** tips for the 5 starting countries of §5.7, plus Vatican, Spain and the United Arab Emirates.

### 5.8 Memories ("Anıların", added 2026-12-07, ADR 0023)

The product owner: "the note is really a diary: we went here and there, it was lovely, these friends were with us." One short note per country is too small for that, and it overlaps with the postcards planned for Phase 4. So the note becomes a list of memories now, as text, and Phase 4 adds photos to the same memories.

- **Where:** a card on the country page for a visited or lived country (like ratings, §5.2), and for any country that already has memories (2026-12-10, the product owner: a memory written on an upcoming trip's page must show on its country page too; one list of memories, seen from the country and from the trip). Unmarked and wishlist countries without memories show no card. Memories are deleted only one by one, by the user. **Written in trips (2026-12-10, product owner):** a new memory is written on a trip's page, with the trip's country and dates filled in; on the country page "Anı ekle" opens the country's trip (or asks which one, upcoming trips left out), and each memory shows the trip it belongs to. Only a country with no trip at all keeps the form on its own page.
- **A memory has:**
  - **Ne zaman** (optional): a month and year ("Nisan 2024") or only a year. Not in the future. The form starts with the country's first-visit year when there is one.
  - **Yazı** (required): free text, up to 2,000 characters (an emoji counts as one), line breaks kept.
  - **Kimlerle** (optional): up to 10 names, each up to 30 characters, typed with commas ("Elif, Can"). Plain names, not accounts.
  - **Nereler** (optional): a short line, up to 120 characters ("Kyoto, Nara"). Free text until cities come (Phase 5).
- **Up to 50 memories per country.**
- **Order:** newest first by "Ne zaman"; memories without a date after them, newest written first.
- **Reading:** a long text shows its first 6 lines and "Devamını oku".
- **Writing:** "Anı ekle" opens a form inside the card (Ne zaman, Yazı, Kimlerle, Nereler) with Kaydet and Vazgeç. "…" on a memory offers Düzenle and Sil; Sil shows the undo toast.
- **The old country note becomes the first memory.**
  - Once, on load: every mark with a note gets a memory with that text, dated with the first-visit year when there is one, and the note is removed from the mark. The memory is saved before the note is removed, so nothing can be lost; running it twice adds nothing twice.
  - The note field leaves the country detail (Phase 1 §5.2). For a visited or lived country, the detail shows "Anılarını yaz ›", linking to the country page's memories, instead.
- **Privacy:** memories and companion names stay on the device. They never go into a share link, a card, a link preview or analytics. Sharing a memory is a Phase 4 choice, private by default (`ARCHITECTURE.md` §13).
- **Overlaps removed (2026-12-07, ADR 0023):**
  - the country note (above);
  - "companions" on a trip (Phase 3): who was there is kept on memories only; a trip shows the names from its memories;
  - a stop's "stay note" (Phase 3): it is a memory linked to the trip;
  - notes on city and place marks (Phase 5): a memory can name a city instead.

### 5.9 Analytics

- **New events:**
  - `country_rated` (category, no score);
  - `list_item_added` (kind, source: own | curated | shared | text);
  - `list_shared` (kind, method: link | card);
  - `list_opened` (from a shared link);
  - `list_copied`;
  - `memory_added` (no text, names, places or date).
- No list text, item names, memory text or country-level scores are sent.

### 5.10 Layout and accessibility

Same rules as Phase 1 §5.16:

- no fixed device sizes;
- tap targets at least 44 px;
- visible focus;
- WCAG AA contrast;
- light and dark mode;
- all text from i18n (TR/EN);
- logical CSS properties.

## 6. Community ratings: rules written now, built in Phase 4

Community averages ("Japonya · Alışveriş 4,8 · 1.240 kişi") need accounts. Someone could mark every country visited and give every one a 1, so these rules are decided now:

1. Only signed-in accounts count. One rating per account, per country and category; a new rating replaces the old one.
2. An average is shown only after at least 20 accounts have rated that country in that category. Before that: "Henüz yeterli puan yok".
3. The middle of the ratings counts, not the extremes: a trimmed mean that drops the top and bottom 10%.
4. **Suspicious patterns are left out of the average:**
   - an account that rates many countries within minutes;
   - an account that gives one score to everything;
   - an account younger than 7 days.
5. Rate limits on the server, and "Bildir" on a country's ratings.
6. The user's own rating is always shown next to the average, so their view is never lost.

## 6a. Decided (2026-12-06)

- Nine rating categories (§5.2), "Güvenlik" included.
- A route belongs to one country. Routes across countries (a Balkan tour) come with trips in Phase 3.
- "Metinden ekle" (§5.3) is in Phase 2; importing from Instagram itself waits for the mobile app.
- Tips are on every country page (§5.7a), written by the product owner; the user's own tips go in the existing country note.
- "Görülecekler" and "Yapılacaklar" are one list.
- No visa data for every passport in Phase 2: only hand-written visa notes for Turkish passports, as tips.
- The Explore tab has no "Gitmek istediklerin" section: the map's wishlist filter already does it.
- The nine rating categories stay; analytics shows which ones testers leave empty, and those can be removed later.
- The Passport "Favorilerin" tiles are the last step.
- (2026-12-07) The country note becomes "Anıların", a list of text memories (§5.8, ADR 0023); photos join them in Phase 4.

## 7. Open questions (decide before the step that needs them)

| Question                                                                              | Proposal                                                    | Needed by     |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------- |
| Who checks Postcards tips that mention rules (dress codes, alcohol, photography)?     | The product owner, with an official link where one exists   | Step 6        |
| Who writes the curated lists, and for which countries first?                          | The product owner writes; Claude can prepare drafts to edit | Step 6        |
| Should the compare link show ratings ("İkiniz de Japonya'ya alışverişte 5 verdiniz")? | Later, as compare `v=2`                                     | After Phase 2 |

## 8. Build order (one step per PR)

1. ADR 0021 (this order, already in this PR). Core: `CountryRating`, `TravelList`, `ListItem`, validation and the "who can rate" rule, with tests. Data: `RatingsRepository`, `ListsRepository`, with tests.
2. Country page with header and ratings (§5.1, §5.2).
3. Lists and routes on the country page; the Explore tab (§5.3, §5.3a, §5.6).
4. List share link: encoding in core, the shared list page, "Listeme ekle", link preview (§5.4).
5. List card (§5.5).
6. Curated lists and Postcards tips, with Turkish visa notes (§5.7, §5.7a).
7. The Passport "Favorilerin" tiles (§5.2).
8. Memories (§5.8): this spec and ADR 0023; then `Postcard` rules, the note migration and `PostcardsRepository` with tests; then the "Anıların" card and the country detail link.

## 9. Out of scope for Phase 2

| Not in Phase 2                                                                        | Phase                                                 |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Countdown, trips, timeline, flights, yearly recap                                     | 3                                                     |
| Community ratings (rules in §6), synced lists, revocable short links, photos in lists | 4                                                     |
| Cities and places, regions of a country (81 provinces first)                          | 5                                                     |
| Visa information for every passport                                                   | Phase 7 at the earliest: changes often, must be exact |
| Prices, customs allowances, tax-free refunds                                          | Not planned: changes often and must be exact          |

## 10. Acceptance criteria

- [ ] Every country has a page at `/[lang]/explore/[code]`, reachable from the map menu, the country detail and the Explore search.
- [ ] Only a visited or lived country can be rated; removing the mark hides its ratings and undo brings them back. Unit tests cover it.
- [ ] A rating is saved at once and survives a reload; tapping the current score clears it.
- [ ] Items can be added, edited, reordered (also with the keyboard), ticked and removed with undo; the 51st item cannot be added.
- [ ] A shared list link contains only the version, nickname, country, kind, item names and notes. A test checks that no done ticks, ratings or dates are in it.
- [ ] Opening a shared list never changes the viewer's data. "Listeme ekle" adds only items they do not have, and undo works.
- [ ] A broken or too-new list link shows a friendly message.
- [ ] The shared list link shows a preview with the country and list title in WhatsApp.
- [ ] The list card is 1080×1350 or 1080×1920 and shows no ticks, ratings or dates.
- [ ] Curated lists show their "checked" month and contain no exact prices.
- [ ] Everything works at 360px with no sideways scroll, in the Android, iPhone (WebKit) and desktop end-to-end runs, in light and dark mode, in Turkish and English.
- [ ] A visited country's page lets the user add, edit and remove memories (with undo); they survive a reload. An old country note shows up as a memory and is no longer on the mark.
- [ ] No memory text, name or place appears in a share link, card, preview or analytics event. A test checks the share link.
- [ ] Unit tests cover every new function in `packages/core` and the new repositories.
