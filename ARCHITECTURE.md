# Postcards – Architecture

Postcards (working name, see §5) is a global travel app. People collect the countries, cities and flights they have taken on one map, see their trips year by year on a timeline, keep "what to buy there" lists and share them with friends, and compare maps with friends. It launches on **web, iPhone and Android together**, once the product is mature (ADR 0010), with one backend for all.

This document describes the target product, the architecture that supports it, and the order in which to build it. Each phase works on its own.

---

## 1. What makes Postcards different

| Pillar | What it is |
| --- | --- |
| **One map** | Countries painted by status (*visited*, *lived*, *want to go*); cities, places and flights as pins. |
| **Trips** | A timeline by year and month, routes, flights with airports, "add to calendar", countdowns, a yearly recap. |
| **Explore and lists** | A page per country with a quick guide and lists: to buy, to eat, to see, to do. Lists can be shared by link. |
| **Friends** | Compare maps by link without an account; follow and comment with an account. |
| **Passport** | Stats, a stamp per country, rare stamps, collections (Schengen, 81 provinces, capitals, UNESCO sites), postcards, share cards. |
| **Celebration** | Every new place is a moment; even loading screens are part of the brand. |

Principles:
- **Global from day one.** Every string comes from `packages/i18n`. Language is detected automatically and can be changed at any time; the layout supports right-to-left languages. Place names show in the user's language; dates, numbers and distances follow the user's locale (km / mi).
- **A feature that costs us nothing is free** (ADR 0014). Only features with a real running cost (AI trip plans, unlimited photos) can be paid. No ads.
- **No daily streak** (ADR 0012): people do not travel every day.
- **Security first** (§13): travel history, future trip dates and photos can reveal when someone's home is empty.

---

## 2. Product scope by phase

Each phase ends in a working state. Business rules written in the web phases live in the shared packages, so the mobile phase does not rewrite them. The launch happens when the closed-beta criteria are met, not on a date (ADR 0010).

| Phase | What is built | Platform |
| --- | --- | --- |
| **Phase 0 – Foundation** | Monorepo, CI, country data, tokens, theme, map geometry (Northern Cyprus, Somaliland and Kosovo mappings, grey areas, small-country dots) | Shared + web |
| **Phase 1 – Map & Passport** | Five-tab navigation skeleton, country marking and notes, country card, search, country list under the map, stats, passport and collections, Schengen collection, first version of celebration and loading animations, share card, compare link, language selection. No sign-up; data stays on the device. | Web |
| **Phase 2 – Country pages & lists** | A page per country (Explore), the user's own ratings in nine categories, tips before going (visa notes for Turkish passports), "what to buy, eat, see and do" lists and routes shared by link with a card, curated lists (ADR 0021). On the device, no sign-up. | Web |
| **Phase 3 – Trips** | Trips, routes, flights and airport data, timeline, "add to calendar" (.ics), countdown, yearly recap, spending per trip in the local currency with its value in the user's currency (idea from the product owner, 2026-12-07; free daily ECB rates, no account). Stored on the device first, moved to the account in Phase 4. | Web |
| **Phase 4 – Account & sharing** | Supabase, Google and Apple sign-in, sync, sign-in invitation, account deletion and data export, postcards and photo upload (R2), lists synced to the account with short links that can be revoked, community ratings with abuse rules, following and comments, report and block, privacy pages | Web |
| **Phase 5 – Cities & places** | City data, cities in the list, pin view with clustering, country progress, regions of a country (Türkiye's 81 provinces first), UNESCO sites and museums, new collections (ADR 0011, ADR 0021) | Web |
| **Phase 6 – Mobile app** | Expo app with the web features, fully usable offline without an account (ADR 0026), plus foldable and large-screen layouts, push, location welcome, haptics, offline lists, widget, finding trips in the photo gallery | Mobile |
| **Phase 7 – Content & polish** | Curated content and lists, email digests, analytics, design and celebration polish, English copy, store pages and screenshots | Both |
| **Closed beta** | 10–20 people: web link, TestFlight and Google Play closed testing | Both |
| **Launch** | App Store and Google Play release | Both |
| **After launch** | Paid features (AI trip plan from "Yeni seyahat planı oluştur" at the top of Seyahatlerim: destination and departure/return dates in, an editable day-by-day trip draft out, ADR 0026; unlimited photos), province and region painting, automatic flight data, boarding-pass scan, groups and rankings | Both |

Until launch, the web app is shared only with a small test group (ADR 0010).

---

## 3. App structure: five tabs

The same structure on web (top navigation) and mobile (bottom navigation). Tabs that are not built yet show a friendly "coming soon" screen.

| Tab | Contents | Phase |
| --- | --- | --- |
| 1. **Map** | World map (painted and pin views), search, country list under the map (cities when expanded), country card | 1, 5 |
| 2. **Trips** | Timeline by year and month, flights, routes, calendar, countdown | 3 |
| 3. **Explore** | Country pages: the user's ratings, to-buy, to-eat and to-see-and-do lists, routes, curated lists, tips; later community ratings and "Where to go this month?" | 2, 4 |
| 4. **Friends** | Compare, shared lists, people you follow | 1 (compare link), 2 (shared lists), 4 |
| 5. **Passport** | Stats, stamps, collections, favourite countries by rating, postcards, yearly recap, settings | 1, 2, 3, 4 |

**Map views.**
- **Painted view:** countries are filled with their status color.
- **Pin view:** cities, places and flight points are pins. Pins show names when zoomed in and cluster when zoomed out ("6 pins in Italy").
- Cities are never painted, only pinned. The data model can carry city and province painting later (ADR 0011); it is not built now.

**Responsive layout.** No screen assumes a fixed device size. Layouts adapt to the window width so the same screens work on small phones, foldables (outer screen, large inner screen, half-folded), tablets and desktop. Large widths show two columns (map on one side, list or timeline on the other).

---

## 4. Web and mobile

Both use the same account and data, with different jobs:

|  | Web (Next.js) | Mobile app (Expo) |
| --- | --- | --- |
| Job | The door: shared lists, compare links, public profiles, pages found on Google | The main experience |
| Public pages | Compare page, shared list pages, public profile, shared cards and postcards, with link previews | — (store listing) |
| Using the app | All five tabs | All five tabs |
| Mobile only | — | Widget, location welcome, haptics on stamps, offline lists and passport, finding trips in the photo gallery (on the device) |
| Notifications | Email and in-app messages | Push |

---

## 5. App identity and languages

- **Name, logo and domain in one place.** The name is not final. The app name, short name, logo paths, domain and social handle live in one configuration module (`packages/core/src/brand`) and in the i18n strings. Components never hard-code them. Renaming the app changes only those files.
- **Languages.** Turkish and English at first; the target is to add Spanish, German, French, Italian and Portuguese soon after.
  - The language is detected from the browser or phone and saved when the user picks one. A language switch is always available (web: top navigation; app: Settings).
  - The document sets `lang` and `dir`. Layout uses logical CSS properties (`margin-inline-start`, `inset-inline-end`) so right-to-left languages (Arabic) work without a rewrite.
  - Shared list pages and store pages are multilingual too.

---

## 6. Key decisions

| Decision | Choice | Reason |
| --- | --- | --- |
| Repo structure | **Monorepo** (pnpm workspaces + Turborepo) | Web and mobile share types, business logic and design tokens. |
| Web app | **Next.js** (App Router, TypeScript) on Vercel | SEO and link previews for public pages; API routes in the same project. |
| Mobile app | **Expo (React Native)** | Reuses the shared TypeScript packages. |
| Launch | **Web and mobile together**, after a closed beta | ADR 0010. |
| Backend | **Supabase**: PostgreSQL, Auth, Edge Functions | One backend for web and mobile; Row Level Security. |
| Photos | **Cloudflare R2** (S3-compatible) | No download charges; portable S3 API. ADR 0013. |
| Free and paid | Features without a running cost are free; paid features are checked through **entitlements**, never by plan name in the UI | ADR 0014. |
| Business logic | **`packages/core`**: pure TypeScript, no React, no browser APIs | Runs on web, mobile and server; easy to unit test. |
| Data access | **Repository interfaces** with interchangeable implementations | Phases 1–3 store data on the device; Phase 4 switches to Supabase without touching the UI. |
| Map | Projection and paths computed with **d3-geo** in `packages/core`, rendered as SVG | Same map data on web (SVG) and mobile (react-native-svg). |
| Identity of things | Countries by **ISO alpha-2**, airports by **IATA code**, cities and places by a **stable source ID** | Never match by name (ADR 0011, ADR 0015). |
| Gamification | Stamps and collections are **computed** from marks, not stored. **No daily streak.** | Rules can change without migrating data; ADR 0012. |
| Animations | Code-based (CSS/SVG) first; a light format shared by web and mobile (e.g. Lottie) only if needed | Small bundle; "reduce motion" respected. |
| Analytics | Privacy-friendly tool behind a small `track()` wrapper, set up before the closed beta | Measures the launch criteria; provider can change. |

---

## 7. System overview

```mermaid
flowchart LR
  subgraph Clients
    W[Web app<br/>Next.js]
    M[Mobile app<br/>Expo, Phase 6]
  end
  subgraph Shared packages
    C[packages/core<br/>domain logic, reference data, map, rules, entitlements]
    D[packages/data<br/>repositories]
    T[packages/tokens<br/>design tokens]
    I[packages/i18n<br/>languages]
  end
  subgraph Supabase
    A[Auth<br/>Google, Apple]
    DB[(PostgreSQL<br/>with RLS)]
    E[Edge Functions<br/>reminders, digests, AI plan]
  end
  R[(Cloudflare R2<br/>photos)]
  W --> C & D & T & I
  M --> C & D & T & I
  D -->|Phases 1–3| L[(On-device storage)]
  D -->|Phase 4+| DB
  D -->|signed URLs| R
  W --> A
  M --> A
  E --> DB
```

---

## 8. Repository structure

```text
postcards/
├── apps/
│   ├── web/                 # Next.js app (Phase 1)
│   └── mobile/              # Expo app (Phase 6)
├── packages/
│   ├── core/                # domain types, rules, reference data, map geometry, brand config, entitlements
│   ├── data/                # repository interfaces + local and Supabase implementations
│   ├── tokens/              # colors, spacing, typography for web and mobile
│   └── i18n/                # strings for every language
├── supabase/
│   ├── migrations/          # versioned SQL schema
│   └── functions/           # Edge Functions
├── docs/
│   ├── analysis.md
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

## 9. Domain model

```ts
// packages/core
type CountryCode = string;                       // ISO 3166-1 alpha-2, e.g. "TR"
type CityId = string;                            // stable ID from the city source, never the name (ADR 0011)
type PlaceId = string;                           // stable ID from the source, e.g. a UNESCO site number
type AirportCode = string;                       // IATA, e.g. "IST" (ADR 0015)
type MarkStatus = 'visited' | 'lived' | 'wishlist';

interface CountryMark {                          // Phase 1
  countryCode: CountryCode;
  status: MarkStatus;
  firstVisitYear?: number;
  note?: string;                                 // read only to move it into a Postcard (ADR 0023)
  createdAt: string;
}

interface CityMark {                             // Phase 5
  cityId: CityId;
  countryCode: CountryCode;
  status: MarkStatus;
  createdAt: string;                             // no note: memories name a city instead (ADR 0023)
}

interface PlaceMark {                            // Phase 5: museums, UNESCO sites, national parks
  placeId: PlaceId;
  countryCode: CountryCode;
  cityId?: CityId;
  status: MarkStatus;
  createdAt: string;
}

interface Trip {                                 // Phase 3
  id: string;
  title: string;
  startDate?: string;                            // never in a share link or public page while upcoming (§13)
  endDate?: string;
  status: 'planned' | 'completed';
  stops: TripStop[];                             // who was there: the companions of its postcards (ADR 0023)
  flights: Flight[];
  visibility: 'private' | 'public';
}

interface TripStop {                             // Phase 3: an ordered stop on the route
  countryCode: CountryCode;
  cityId?: CityId;
  order: number;
  arrivalDate?: string;
  departureDate?: string;
  transportFromPrevious?: 'flight' | 'train' | 'car' | 'bus' | 'boat' | 'other';
}

interface Flight {                               // Phase 3, entered by hand
  id: string;
  tripId?: string;
  from: AirportCode;
  to: AirportCode;
  date: string;
  flightNumber?: string;
}

interface Postcard {                             // "Anı": Phase 2 as text on the device (ADR 0023); photos in Phase 4
  id: string;
  countryCode: CountryCode;
  date?: string;                                 // "2024" or "2024-04"
  text: string;                                  // max 2,000 characters
  companions?: string[];                         // plain names, max 10 × 30 characters
  places?: string;                               // max 120 characters, until cities (Phase 5)
  createdAt: string;
  updatedAt: string;
  tripId?: string;                               // Phase 3
  cityId?: CityId;                               // Phase 5
  photoKeys?: string[];                          // Phase 4: R2 object keys (ADR 0013)
  visibility?: 'private' | 'public';             // Phase 4; private when missing
}

interface CountryRating {                        // Phase 2: the user's own, only for visited or lived countries
  countryCode: CountryCode;
  scores: Partial<Record<RatingCategory, 1 | 2 | 3 | 4 | 5>>;
  updatedAt: string;
}

type RatingCategory =
  | 'shopping' | 'nature' | 'food' | 'culture' | 'budget' | 'transport' | 'kids' | 'cleanliness' | 'safety';

interface TravelList {                           // Phase 2 on the device; synced from Phase 4
  id: string;
  countryCode: CountryCode;
  cityId?: CityId;                               // Phase 5
  kind: 'buy' | 'eat' | 'see' | 'route';          // 'see' = to see and do; several routes per country, one of each other kind
  title?: string;                                // routes only, e.g. "Endülüs"
  items: ListItem[];                             // in screen order; a separate table from Phase 4 (§11)
  createdAt: string;
  updatedAt: string;
  shareId?: string;                              // Phase 4: long random ID when shared; removed to revoke the link
}

interface ListItem {                             // Phase 2
  id: string;
  name: string;                                  // max 80 characters
  note?: string;                                 // max 140 characters
  days?: number;                                 // route stops only, 1–30
  done: boolean;                                 // never in a share link or card
  photoKey?: string;                             // Phase 4
  placeId?: PlaceId;                             // Phase 5
}

type Plan = 'free' | 'premium';                  // stored on the profile (ADR 0014)
type Entitlement = 'ai-trip-plan' | 'unlimited-photos' | 'high-res-photos';

interface Entitlements {                         // computed from the plan; the UI asks only this
  has(feature: Entitlement): boolean;
  limit(quota: 'photos-per-postcard' | 'photos-total' | 'ai-plans-per-month'): number;
}

interface Stamp {                                // computed, not stored
  countryCode: CountryCode;
  earnedAt: string;
  rare: boolean;                                 // Phase 1: from a fixed list (Phase 1 spec §5.11)
}

interface Collection {                           // computed, not stored
  id: string;                                    // e.g. "first-10", "all-continents", "schengen", "tr-provinces"
  progress: number;                              // 0–1
  completed: boolean;
}
```

Business rules are pure functions in `packages/core`: titles, world percentage, stats, stamps, collections, comparison, and later city, trip and flight rules (great-circle distance, "you flew around the world 1.4 times").

**City rules (ADR 0011):**
- Marking a city as visited or lived makes its country visited, if the country is unmarked or on the wishlist. A country marked lived stays lived.
- A city on the wishlist does not change its country. Removing a city does not change its country.
- A country can be marked without any cities.

**Trip rules (Phase 3):**
- A planned trip moves its wishlist countries to "upcoming trip"; when the trip ends, the app suggests marking them visited.
- A completed trip suggests marking its countries and cities visited.

## 10. Data access

The UI never talks to storage directly:

```ts
// packages/data
interface MarksRepository {
  list(): Promise<CountryMark[]>;
  upsert(mark: CountryMark): Promise<void>;
  remove(code: CountryCode): Promise<void>;
}
// Phase 1: PreferencesRepository (theme, language)
// Phase 2: RatingsRepository, ListsRepository, PostcardsRepository (text only, ADR 0023)
// Phase 3: TripsRepository (trips, stops, flights)
// Phase 4: PhotosRepository (R2 via signed URLs),
//          FollowsRepository, ProfileRepository (plan → entitlements)
// Phase 5: CityMarksRepository, PlaceMarksRepository
```

| Phase | Implementation |
| --- | --- |
| 1–3 | Local repositories (on-device storage) |
| 4 | Guests keep the local repositories. With an account: synced repositories, a full local copy plus a sync queue to Supabase; on first sign-in, local data is uploaded once |
| 6 | The same on mobile: guests work fully offline; with an account the device keeps a full copy, edits offline and syncs later (ADR 0026) |

## 11. Database (from Phase 4)

> **Phase 4 (ADR 0028):** the schema actually built is in `supabase/migrations/`. A trip's stops, flights and expenses and a list's items are `jsonb` columns of their record, not separate tables, and every synced row carries `updated_at` and `deleted_at`. The sketch below remains the plan for the social tables.

```sql
create table profiles (
  id uuid primary key references auth.users,
  username text unique,
  display_name text,
  locale text,
  visibility text not null default 'followers' check (visibility in ('followers', 'public')),
  plan text not null default 'free' check (plan in ('free', 'premium')),   -- ADR 0014; changed only by the server
  created_at timestamptz default now()
);

create table country_marks (
  user_id uuid references profiles on delete cascade,
  country_code char(2) not null,
  status text not null check (status in ('visited', 'lived', 'wishlist')),
  first_visit_year int,                 -- no note: notes are postcards (ADR 0023)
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

create table place_marks (
  user_id uuid references profiles on delete cascade,
  place_id text not null,
  country_code char(2) not null,
  city_id text,
  status text not null check (status in ('visited', 'lived', 'wishlist')),
  created_at timestamptz default now(),
  primary key (user_id, place_id)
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
  arrival_date date,
  departure_date date,
  transport_from_previous text
);

create table flights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles on delete cascade,
  trip_id uuid references trips on delete set null,
  from_airport char(3) not null,        -- IATA (ADR 0015)
  to_airport char(3) not null,
  flight_date date not null,
  flight_number text
);

create table postcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles on delete cascade,
  trip_id uuid references trips on delete set null,
  country_code char(2) not null,
  city_id text,
  date text check (date ~ '^\d{4}(-\d{2})?$'),   -- a year or a month (ADR 0023)
  text text not null check (char_length(text) <= 2000),
  companions text[] not null default '{}',
  places text,
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table postcard_photos (
  postcard_id uuid references postcards on delete cascade,
  object_key text not null,             -- R2 key; never public by URL alone (ADR 0013)
  photo_order int not null,
  primary key (postcard_id, photo_order)
);

create table travel_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles on delete cascade,
  country_code char(2) not null,
  city_id text,
  kind text not null check (kind in ('buy', 'eat', 'see', 'route')),
  title text not null,
  source text not null check (source in ('user', 'curated')),
  share_id text unique,                 -- long random ID; null = not shared
  created_at timestamptz default now()
);

create table list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid references travel_lists on delete cascade,
  name text not null,
  note text,
  photo_key text,
  place_id text,
  done boolean not null default false,
  item_order int not null
);

create table follows (
  follower_id uuid references profiles on delete cascade,
  following_id uuid references profiles on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz default now(),
  primary key (follower_id, following_id)
);

create table comments (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references profiles on delete cascade,
  target_type text not null check (target_type in ('list', 'postcard')),
  target_id uuid not null,
  body text not null,
  created_at timestamptz default now()
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references profiles on delete cascade,
  target_type text not null,
  target_id uuid not null,
  reason text,
  created_at timestamptz default now()
);

create table blocks (
  blocker_id uuid references profiles on delete cascade,
  blocked_id uuid references profiles on delete cascade,
  primary key (blocker_id, blocked_id)
);

create table notification_settings (
  user_id uuid references profiles on delete cascade,
  kind text not null,                   -- e.g. 'compare_reply', 'countdown', 'friend_new_country'
  channel text not null check (channel in ('push', 'email', 'in_app')),
  enabled boolean not null default true,
  primary key (user_id, kind, channel)
);
```

Row Level Security on every table: users read and write only their own rows. Followers see what a profile shares with followers; a public profile and public content are readable by anyone, except upcoming trip dates (§13). Every table has access tests.

## 12. API and notifications

- Web and mobile read and write data through the Supabase client, protected by RLS.
- Server-side work goes to Next.js route handlers or Supabase Edge Functions:
  - `GET /api/card` → share card image (PNG)
  - `GET /api/og/compare` → link preview for a compare link (Phase 1 spec §5.12)
  - `GET /l/[shareId]` → public page of a shared list, with link preview
  - `GET /api/og/[username]` → link preview for public profiles
  - `POST /api/photos/upload-url` → short-lived signed upload URL for R2, after checking the user, entitlements, type and size
  - `GET /api/photos/[id]` → short-lived signed read URL, only if the viewer may see the postcard
  - `POST /api/ai/trip-plan` → AI trip plan (after launch, ADR 0026): destination, departure and return dates, optional interests → a day-by-day trip draft; checks the account, the entitlement and the monthly limit; the AI key stays on the server; never receives memories, companions or notes
  - scheduled functions → countdown reminders, email digests, database export (backup)
- `.ics` calendar files are generated on the device; no server needed.
- Endpoints are documented in `docs/api.md`.

**Notifications.** Few and meaningful; the user can turn off each kind on each channel.

| Channel | Where | What for |
| --- | --- | --- |
| Push | Mobile app | Location welcome, compare replies, countdown, a friend's new country |
| Email | Web users; weekly or monthly digest | Curated routes and lists |
| In-app message | Both | Shown when the app opens: "Your friend replied!" |

No notification asks the user to keep a daily streak (ADR 0012).

## 13. Security and privacy

Travel history, future trip dates and photos can show when someone's home is empty. Security is a requirement, not a polish step.

| Area | Rule |
| --- | --- |
| Data access | RLS on every table; access tests for every table. |
| Upcoming trips | Upcoming trip dates never appear in a share link, a public page, a link preview or a public profile. |
| Sign-in | Google and Apple only; no passwords stored. Session tokens in secure storage on mobile (iOS Keychain, Android Keystore). |
| Share links | Server-stored shares (lists, profiles) use long random IDs, can be revoked at any time and carry no personal data. The Phase 1 compare link has no server: it carries only country codes and a nickname (Phase 1 spec §5.12). |
| Secrets | Only in environment variables on the server; never in the app bundle or the repo. Secret scanning runs in CI. |
| Input and server | Every input validated on the server with the shared validators in `packages/core`; rate limits, especially on upload and AI endpoints; security headers on the web (CSP, HSTS). |
| Photos | EXIF removed on the device; signed, short-lived URLs; private by default; type and size checked (ADR 0013). |
| Dependencies | Dependabot; GitHub code scanning (CodeQL); GitHub Actions pinned to commit SHAs. |
| Accounts | Two-factor authentication on every service account; admin access limited to the owner. |
| Logs | No personal data, locations or tokens in logs. |
| Location | Used only with permission and only to detect the country or city; no location history stored. |
| Mobile | OWASP MASVS checklist reviewed before launch. |
| Reporting | `security.txt` with a contact for vulnerability reports. |
| Privacy | Privacy policy and terms before launch (KVKK, GDPR); data export and in-app account deletion; report and block on shared content. |

A separate security review (RLS, open endpoints, secrets, dependencies) is done before launch and kept as a checklist in `docs/security.md`.

---

## 14. Build order

### Phase 0 – Foundation (done)
1. Monorepo, lint, TypeScript strict, Jest, CI.
2. Vercel.
3. Country data (ISO codes, TR/EN names, continents, regions; Northern Cyprus as XN, Somaliland inside SO, Kosovo as XK) and map geometry (grey territories, dots for small countries).

### Phase 1 – Map & Passport (web)
1. Domain rules; `LocalMarksRepository`. *(done)*
2. Map: tap to mark (3a). *(done)* End-to-end tests with Playwright; zoom, pan and keyboard (3b).
3. App identity config and language selection.
4. Five-tab navigation skeleton with "coming soon" screens.
5. Country list under the map with filters and search.
6. Country card: status, first visit year, note.
7. Stats.
8. Passport: stamps, collections (Schengen included), rare stamps.
9. Celebration and loading animations.
10. Share card.
11. Compare link.
12. First visit, sample marks and the Instagram in-app browser.
13. Design applied through `packages/tokens`; analytics; deploy for the test group.

### Phase 2 – Country pages & lists (web, on the device)
1. ADR 0021 and this order; `CountryRating`, `TravelList`, `ListItem` and their rules; `RatingsRepository`, `ListsRepository`.
2. Country page in Explore with the user's ratings.
3. Lists on the country page; the Explore tab with "Listelerim".
4. List share link, the shared list page with "Listeme ekle", link preview.
5. The list card.
6. Curated lists and tips, with visa notes for Turkish passports; favourite countries in the Passport.

### Phase 3 – Trips (web, on the device)
1. Airport data (ADR 0015); `Trip`, `TripStop`, `Flight` and their rules.
2. Timeline by year and month with upcoming trips and countdown.
3. Flights: airport search, arcs on the map, flight stats.
4. Routes; "add to calendar" (.ics).
5. Yearly recap cards.

### Phase 4 – Account, lists & sharing (web)
1. Supabase project, migrations, RLS and access tests.
2. Google and Apple sign-in; sign-in invitation; local data uploaded once; account deletion and data export.
3. Supabase repositories; plan and entitlements.
4. Photo upload to R2 for postcards (memories, ADR 0023).
5. Lists synced to the account; short list links that can be revoked; community ratings with the abuse rules from Phase 2's spec.
6. Following, comments, report and block; privacy pages.

### Phase 5 – Cities & places (web)
1. City data source and licence (ADR); `CityMark` and city rules.
2. Cities in the country list; pin view with clustering.
   - Product owner, 2026-12-08: a second switch under the map, "Şehir bazlı göster", next to "Sadece gezdiklerim". The side list becomes a tree, continent → country → city, each level opening on demand.
3. Country progress and one-tap wishlist.
4. Regions of a country, Türkiye's 81 provinces first (pins and x/81); capitals and city collections.
5. Places (UNESCO sites, museums, national parks) and their collections.

### Phase 6 – Mobile app
1. `apps/mobile` with Expo, reusing the shared packages; adaptive layouts for small, foldable and large screens.
2. Map with react-native-svg.
3. Push, location welcome, haptics, offline lists.
4. Widget; finding past trips from photo locations, on the device.

### Phase 7 – Content & polish
1. Curated routes and lists; email digests.
2. Analytics; design and celebration polish; English copy.
3. Store pages and screenshots.

### Closed beta and launch
1. Closed beta with 10–20 people.
2. Launch when the criteria in ADR 0010 are met.

Each step is one spec section, one branch and one PR.
