# Postcards – Architecture

Postcards is a personal travel world: the countries and cities you have been to, where you lived, where you want to go, and your trips as digital postcards. You can challenge friends with your map. It launches on **web and mobile together**, once the product is mature (ADR 0010), with one backend for both.

This document describes the target product, the architecture that supports it, and the order in which to build it. Each phase works on its own.

---

## 1. What makes Postcards different

Many apps only color a world map. Postcards combines these and adds reasons to come back between trips:

| Pillar | What it is |
| --- | --- |
| **My World Map** | Mark countries and cities as *visited*, *lived* or *want to go*. Türkiye's 81 provinces have their own map. |
| **Travel Stats** | Countries, cities, continents, most visited continent, first trip, latest place: fun facts, not just a count. |
| **Digital Passport** | A stamp for every country, rare stamps and collections to complete: first 5, 10, 25 countries, every continent, regions, Schengen, 81 provinces, capitals. |
| **Celebration** | Every new place is a moment: the stamp lands, confetti for milestones, a card to share. |
| **Challenge a friend** | Send a link and compare maps: shared countries, who is ahead, where to go next. |
| **Postcards** | A photo, note and date from a trip; private by default, shareable when you want. |

What only Postcards has:
- **Turkish and English from day one**, global data: every string comes from `packages/i18n`, so a new language is translation work only. Place names show in the user's language; dates, numbers and distances follow the user's locale.
- **Curated content** from the @postcards.fromworld Instagram account (route of the week, ready-made travel lists), so the app is never empty.
- **No daily streak** on purpose (ADR 0012): people do not travel every day.

---

## 2. Product scope by phase

Each phase ends in a working state. The launch happens when the closed-beta criteria are met, not on a date (ADR 0010).

| Phase | What is built | Platform |
| --- | --- | --- |
| **Phase 0 – Foundation** | Monorepo, CI, country data, tokens, theme, map geometry | Shared + web |
| **Phase 1 – Map & Passport** | Country marking, detail, search, stats, passport and collections, rare stamps, Schengen collection, celebration, share card, challenge link. No sign-up; data stays in the browser. | Web (logic in shared packages) |
| **Phase 2 – Cities & places** | City data and marking, Türkiye province map, country progress ("4 popular cities, 1 visited"), city collections; places (museums, UNESCO sites, national parks) and their collections; markable territories | Web |
| **Phase 3 – Account & postcards** | Supabase, Google and Apple sign-in, sync, sign-in invitation, postcards with photos, trips, public profile, home page, wishlist countdown, travel lists (to buy, to eat, to see) and curated lists | Web |
| **Phase 4 – Mobile app** | Expo app with the web features plus push notifications, location welcome, haptics, home-screen widget, finding past trips in the photo gallery | Mobile |
| **Phase 5 – Content & polish** | Route of the week, email digests, seasonal challenges, analytics, traveler levels, design and celebration polish, English copy review, quick country-guide items (currency, official links, "open in Google Maps") | Both |
| **Closed beta** | 10–20 people: web link, TestFlight and Google Play closed testing | Both |
| **Launch** | Announcement on Instagram; App Store and Google Play release | Both |
| **After launch** | Day-by-day plans, "on this day", yearly recap, friend groups and rankings, community feed | Both |

Until launch, the web app is shared only with a small test group, not announced on Instagram (ADR 0010).

---

## 3. Web and mobile

Both use the same account and data, with different jobs:

|  | Web (Next.js) | Mobile app (Expo) |
| --- | --- | --- |
| Job | The door: introduce, spread, lead to the app | The main experience |
| Public pages | Challenge page, public profile, shared cards and postcards, with link previews and search-engine indexing | — (store listing) |
| Using the map | Yes: marking, passport, stats | Yes |
| Mobile only | — | Location welcome ("Welcome to Italy, get your stamp"), haptics on stamps, offline passport, home-screen widget, finding trips in the photo gallery (on the device) |
| Notifications | Email and in-app messages | Push |

The most exciting moments (location stamps, haptic celebration, widget) stay in the app. At key moments on the web, for example after answering a challenge, the user is invited to the app.

Most logic lives in the shared packages, so the mobile app does not rewrite it. The Phase 1 web screens become the web experience at launch.

---

## 4. Key decisions

These are made now so that later phases do not require a rewrite.

| Decision | Choice | Reason |
| --- | --- | --- |
| Repo structure | **Monorepo** (pnpm workspaces + Turborepo) | Web and mobile share types, business logic and design tokens. |
| Web app | **Next.js** (App Router, TypeScript) on Vercel | SEO and link previews for public pages; API routes in the same project. |
| Mobile app | **Expo (React Native)** | Reuses the shared TypeScript packages and existing React knowledge. |
| Launch | **Web and mobile together**, after a closed beta | ADR 0010. |
| Backend | **Supabase**: PostgreSQL, Auth, Edge Functions | One backend for web and mobile; Row Level Security. |
| Photos | **Cloudflare R2** (S3-compatible object storage) | No egress charges; S3 API keeps it portable. ADR 0013. |
| Business logic | **`packages/core`**: pure TypeScript, no React, no browser APIs | Runs unchanged on web, mobile and server; easy to unit test. |
| Data access | **Repository interfaces** with interchangeable implementations | Phases 1–2 store data locally; Phase 3 switches to Supabase without touching the UI. |
| Map | Projection and paths computed with **d3-geo** in `packages/core`, rendered as SVG | Same map data on web (SVG) and mobile (react-native-svg). |
| Place identity | Countries by **ISO alpha-2**; cities and places by a **stable ID from the source data** | Never match by name (ADR 0011). |
| Gamification | Stamps and collections are **computed** from marks by pure functions, not stored. **No daily streak.** | Rules can change without migrating data; ADR 0012. |
| Languages | **i18n from day one** (Turkish, English) | Global product. |
| Analytics | Event tracking behind a small `track()` wrapper (e.g. PostHog) | Measures whether people come back; provider can change. |

---

## 5. System overview

```mermaid
flowchart LR
  subgraph Clients
    W[Web app<br/>Next.js]
    M[Mobile app<br/>Expo, Phase 4]
  end
  subgraph Shared packages
    C[packages/core<br/>domain logic, reference data, map, stamps]
    D[packages/data<br/>repositories]
    T[packages/tokens<br/>design tokens]
    I[packages/i18n<br/>TR / EN]
  end
  subgraph Supabase
    A[Auth<br/>Google, Apple]
    DB[(PostgreSQL<br/>with RLS)]
    E[Edge Functions<br/>reminders, digests]
  end
  R[(Cloudflare R2<br/>postcard photos)]
  W --> C & D & T & I
  M --> C & D & T & I
  D -->|Phases 1–2| L[(Local storage)]
  D -->|Phase 3+| DB
  D -->|signed URLs| R
  W --> A
  M --> A
  E --> DB
```

---

## 6. Repository structure

```text
postcards/
├── apps/
│   ├── web/                 # Next.js app (Phase 1)
│   └── mobile/              # Expo app (Phase 4)
├── packages/
│   ├── core/                # domain types, rules, reference data, map geometry, stamps
│   ├── data/                # repository interfaces + local and Supabase implementations
│   ├── tokens/              # colors, spacing, typography for web and mobile
│   └── i18n/                # TR and EN strings
├── supabase/
│   ├── migrations/          # versioned SQL schema
│   └── functions/           # Edge Functions
├── docs/
│   ├── analysis.md          # problem, users, user stories, flows
│   ├── api.md
│   ├── security.md
│   ├── ai-workflow.md
│   └── decisions/           # architecture decision records (ADR)
├── SPEC.md                  # spec of the phase in progress
├── CLAUDE.md
├── ARCHITECTURE.md
└── README.md
```

---

## 7. Domain model

```ts
// packages/core
type CountryCode = string;                       // ISO 3166-1 alpha-2, e.g. "TR"
type CityId = string;                            // stable ID from the city source, never the name (ADR 0011)
type MarkStatus = 'visited' | 'lived' | 'wishlist';

interface CountryMark {                          // Phase 1
  countryCode: CountryCode;
  status: MarkStatus;
  firstVisitYear?: number;
  note?: string;
  createdAt: string;
}

interface CityMark {                             // Phase 2
  cityId: CityId;
  countryCode: CountryCode;
  status: MarkStatus;
  createdAt: string;
}

interface PlaceMark {                            // Phase 2, sketch: museums, UNESCO sites, national parks
  placeId: string;                               // stable ID from the source, e.g. a UNESCO site number
  countryCode: CountryCode;
  cityId?: CityId;
  status: MarkStatus;
  createdAt: string;
}

interface Trip {                                 // Phase 3
  id: string;
  title: string;
  startDate?: string;
  endDate?: string;
  status: 'planned' | 'completed';
  stops: TripStop[];
  visibility: 'private' | 'public';
}

interface TripStop {
  countryCode: CountryCode;
  cityId?: CityId;
  order: number;
  arrivalDate?: string;
}

interface Postcard {                             // Phase 3
  id: string;
  tripId?: string;
  countryCode: CountryCode;
  cityId?: CityId;
  date?: string;
  note?: string;
  photoKeys: string[];                           // R2 object keys (ADR 0013)
  visibility: 'private' | 'public';
  createdAt: string;
}

interface TravelList {                           // Phase 3, sketch: to buy / to eat / to see
  id: string;
  countryCode: CountryCode;
  cityId?: CityId;
  kind: 'buy' | 'eat' | 'see';
  title: string;
  source: 'user' | 'curated';
}

interface ListItem {                             // Phase 3, sketch
  listId: string;
  name: string;
  note?: string;
  photoKey?: string;
  done: boolean;
}

interface Stamp {                                // computed, not stored
  countryCode: CountryCode;
  earnedAt: string;
  rare: boolean;                                 // Phase 1: from a fixed list (SPEC.md §5.11)
}

interface Collection {                           // computed, not stored
  id: string;                                    // e.g. "first-10", "all-continents", "schengen", "tr-provinces"
  progress: number;                              // 0–1
  completed: boolean;
}
```

Business rules are pure functions in `packages/core`: `getTravelerTitle`, `getWorldPercent`, `getTravelStats`, `getStamps`, `getCollections`, and from Phase 2 the city rules.

**City rules (ADR 0011):**
- Marking a city as visited or lived makes its country visited, if the country is unmarked or on the wishlist. A country marked lived stays lived.
- A city on the wishlist does not change its country.
- Removing a city does not change its country.
- A country can be marked without any cities.
- A completed trip marks its countries and cities as visited.

## 8. Data access

The UI never talks to storage directly:

```ts
// packages/data
interface MarksRepository {
  list(): Promise<CountryMark[]>;
  upsert(mark: CountryMark): Promise<void>;
  remove(code: CountryCode): Promise<void>;
}
// Phase 2: CityMarksRepository, PlaceMarksRepository; Phase 3: TripsRepository,
// PostcardsRepository, PhotosRepository (R2 via signed URLs), all with the same pattern
```

| Phase | Implementation |
| --- | --- |
| 1–2 | Local repositories (localStorage) |
| 3 | Supabase repositories; on first sign-in, local data is uploaded once |
| 4 | Same Supabase repositories on mobile; on-device storage as offline cache |

## 9. Database (from Phase 3)

```sql
create table profiles (
  id uuid primary key references auth.users,
  username text unique,
  display_name text,
  is_public boolean default false,
  created_at timestamptz default now()
);

create table country_marks (
  user_id uuid references profiles on delete cascade,
  country_code char(2) not null,
  status text not null check (status in ('visited', 'lived', 'wishlist')),
  first_visit_year int,
  note text,
  created_at timestamptz default now(),
  primary key (user_id, country_code)
);

create table city_marks (
  user_id uuid references profiles on delete cascade,
  city_id text not null,                -- stable source ID (ADR 0011)
  country_code char(2) not null,
  status text not null check (status in ('visited', 'lived', 'wishlist')),
  created_at timestamptz default now(),
  primary key (user_id, city_id)
);

create table trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles on delete cascade,
  title text not null,
  start_date date,
  end_date date,
  status text not null check (status in ('planned', 'completed')),
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  created_at timestamptz default now()
);

create table trip_stops (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references trips on delete cascade,
  country_code char(2) not null,
  city_id text,
  stop_order int not null,
  arrival_date date
);

create table postcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles on delete cascade,
  trip_id uuid references trips on delete set null,
  country_code char(2) not null,
  city_id text,
  date date,
  note text,
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  created_at timestamptz default now()
);

create table postcard_photos (
  postcard_id uuid references postcards on delete cascade,
  object_key text not null,             -- R2 key; the file is never public by URL alone (ADR 0013)
  photo_order int not null,
  primary key (postcard_id, photo_order)
);

create table notification_settings (
  user_id uuid references profiles on delete cascade,
  kind text not null,                   -- e.g. 'challenge_reply', 'countdown', 'weekly_route'
  channel text not null check (channel in ('push', 'email', 'in_app')),
  enabled boolean not null default true,
  primary key (user_id, kind, channel)
);
```

`place_marks`, `travel_lists` and `list_items` follow the same pattern and are written with their phase. Row Level Security: users read and write only their own rows; public profiles, public trips and public postcards are readable by anyone.

## 10. Notifications

Few and meaningful; the user can turn off each kind on each channel.

| Channel | Where | What for |
| --- | --- | --- |
| Push | Mobile app (Phase 4) | Location welcome, challenge replies, wishlist countdown |
| Email | Web users; weekly or monthly digest for everyone (Phase 5) | Route of the week, seasonal challenges |
| In-app message | Both | Shown when the site or app opens: "Your friend replied!" |

No notification ever asks the user to keep a daily streak (ADR 0012).

## 11. API

- Web and mobile read and write data through the Supabase client, protected by RLS.
- Server-side work goes to Next.js route handlers or Supabase Edge Functions:
  - `GET /api/card` → share card image (PNG)
  - `GET /api/og/challenge` → link preview for a challenge link (SPEC.md §5.12)
  - `GET /api/og/[username]` → link preview for public profiles
  - `POST /api/photos/upload-url` → short-lived signed upload URL for R2, after checking the user, file type and size
  - `GET /api/photos/[id]` → short-lived signed read URL, only if the viewer may see the postcard
  - scheduled functions → countdown reminders and email digests
- Endpoints are documented in `docs/api.md`.

## 12. Security

- RLS on every table; no table without a policy.
- Secrets only in environment variables (Vercel, Supabase, R2), never in the repo.
- Photos (ADR 0013):
  - Resized on the device before upload: long edge 1600 px, about 80% quality, plus a ~400 px preview. The original stays on the phone.
  - Location, date and device metadata (EXIF) are removed before upload, so a public postcard never leaks where the user lives.
  - Uploads only through signed URLs; type and size limits are checked when the URL is issued.
  - Private by default. R2 has no Row Level Security, so the server checks who may read a photo before it issues a signed read URL.
- Challenge links carry only country (later city) codes and a nickname; never notes, years or photos (SPEC.md §5.12).
- Input validation with shared validators in `packages/core`.

---

## 13. Build order

### Phase 0 – Foundation
1. Create the monorepo: `apps/web` (Next.js), `packages/core`, `packages/data`, `packages/tokens`, `packages/i18n`.
2. Lint, TypeScript strict mode, Jest, and a GitHub Actions workflow that runs them on every PR.
3. Connect `apps/web` to Vercel.
4. Country reference data (ISO codes, TR/EN names, continents, regions) and map geometry in `packages/core`.

### Phase 1 – Map & Passport (web)
1. Domain rules with unit tests: title, percentage, stats, stamps, collections.
2. `LocalMarksRepository`.
3. Map: tap to mark (3a); end-to-end tests with Playwright; zoom, pan and keyboard (3b).
4. Country detail: status, first visit year, note.
5. Search and lists.
6. Travel Stats screen.
7. Passport screen: stamps, collections, Schengen collection, rare stamps.
8. Celebration.
9. Share card.
10. Challenge a friend.
11. First visit, sample marks and the Instagram in-app browser.
12. Design from the chosen reference applied through `packages/tokens`.
13. Analytics events; deploy for the test group.

### Phase 2 – Cities & places (web)
1. City data source and licence (ADR); `CityMark`, city rules and city stats in `packages/core`.
2. City marking on the map: dots on marked countries, names when zoomed in.
3. Country progress in the detail ("4 popular cities, 1 visited") and one-tap wishlist.
4. Türkiye province map (81 provinces) and Türkiye collections.
5. City collections (European capitals, world capitals, "Spain's big 5").
6. Places (museums, UNESCO sites, national parks): data, marking, collections.
7. Territories (Greenland, Puerto Rico, New Caledonia, …) as markable places that do not count as countries (ADR 0005).

### Phase 3 – Account & postcards (web)
1. Supabase project, migrations, RLS.
2. Google and Apple sign-in; the sign-in invitation ("Don't lose your 23 countries"); local data uploaded once on first sign-in.
3. Supabase repositories.
4. Postcards with photo upload to R2; trips and trip album.
5. Public profile page with link preview; home page.
6. Wishlist countdown.
7. Travel lists (to buy, to eat, to see) and curated lists.

### Phase 4 – Mobile app
1. `apps/mobile` with Expo, reusing the shared packages.
2. Map with react-native-svg.
3. Push notifications, location welcome, haptics.
4. Offline passport and home-screen widget.
5. Finding past trips from photo locations, processed on the device.

### Phase 5 – Content & polish
1. Route of the week and email digests.
2. Seasonal challenges ("3 new countries in 2027").
3. Traveler levels and badge titles on top of the six titles (ADR 0003).
4. Design and celebration polish; English copy review.
5. Quick country-guide items: currency, official visa and transport links, "open in Google Maps".

### Closed beta and launch
1. Closed beta with 10–20 people on web, TestFlight and Google Play closed testing.
2. Launch when the criteria in ADR 0010 are met.

Each step is one spec section, one branch and one PR.
