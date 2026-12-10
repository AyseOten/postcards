# Spec: Postcards Phase 6 – Mobile app (draft)

Status: draft for the product owner (2026-12-10). Decision record: ADR 0035 (proposed).
Builds on ARCHITECTURE.md §2 (Phase 6), §4 (web and mobile) and ADR 0026 (offline first).

## 1. Problem

The app exists only on the web. Most people keep their travels on their phone; the product
owner wants the mobile app next, and it has to pass App Store review the first time.

## 2. Goal

An Expo (React Native) app for iPhone and Android with the web's features, fully usable offline
and without an account, sharing the web's rules, data and texts, and ready for TestFlight and
the App Store.

## 3. What is shared, what is new

| Layer | Shared as is | New for mobile |
|---|---|---|
| Rules (`packages/core`) | everything: countries, map geometry, trips, stamps, weather summary, sync rules | none |
| Data (`packages/data`) | repositories, outbox, sync engine, account upload, codecs | a storage adapter (SQLite key–value), documents on the file system |
| Texts (`packages/i18n`) | all strings, TR and EN | none |
| Design (`packages/tokens`) | colours, spacing, type, radii | a JS export of the tokens for StyleSheet (the web reads CSS variables) |
| React logic (new `packages/app`) | the data hooks (`useMarks`, `useTrips`, `useMemories`, `useRatings`, `useLists`), the sync provider's logic, `useDataVersion` | moved out of `apps/web`, with no DOM |
| Screens | none | all screens in React Native (`apps/mobile`) |

The web stays as it is; moving the hooks to `packages/app` is a refactor with the web's tests
as the safety net.

## 4. Scope

**v1, for TestFlight** (in this order):
1. Map: the world map with marking, the status menu, undo, zoom and pan, the country list.
2. Passport: cover, stamps, collections, the share card (saved or sent through the share sheet).
3. Trips: list, trip page, Hazırlık, Rezervasyonlar, Belgeler (camera and files), Hava ve saat,
   spending, memories.
4. Ayarlar: language, home currency, theme, account (Google and Apple), sync, data download,
   account deletion, privacy and terms.
5. Explore and country pages; lists and routes.
6. Friends: compare links open in the app (deep links) or on the web.

**Later (Phase 6 part 2):** push (countdown, compare replies), location welcome, widget, trips
found from photo locations, haptics on stamps beyond the basics.

**Not in mobile:** public pages and link previews stay on the web (ARCHITECTURE.md §4).

## 5. How it works

- **Navigation:** Expo Router, five tabs at the bottom (Harita, Seyahatler, Keşfet, Arkadaşlar,
  Pasaport), Ayarlar from the gear, the same as the web.
- **Storage:** Expo's SQLite key–value store implements the `KeyValueStorage` interface the
  local repositories already use (synchronous, like `localStorage`), so repositories, outbox and
  sync run unchanged. The same keys (`postcards.*.v1`) are used. It works in Expo Go (ADR 0035
  amendment: MMKV did not).
- **Documents:** a `FileSystemDocumentsRepository` (expo-file-system) with the same interface as
  the IndexedDB one; files picked with expo-document-picker or the camera (expo-image-picker).
  Still on the device only.
- **Map:** the paths from `packages/core` drawn with `react-native-svg`; pinch and pan with
  `react-native-gesture-handler` and `react-native-reanimated`; the same zoom limits.
- **Sign-in:** native Google sign-in and Sign in with Apple (`expo-apple-authentication`),
  then `supabase.auth.signInWithIdToken`; the session in `expo-secure-store` (Keychain and
  Keystore, ARCHITECTURE.md §12).
- **Weather and rates:** the app calls the web's `/api/weather` and `/api/rates`, so MET Norway
  still sees our User-Agent and cache, and no key is in the app.
- **Share:** `react-native-view-shot` for the cards, the system share sheet (`expo-sharing`).
- **Layouts:** no fixed device sizes; the same breakpoints idea with `useWindowDimensions`
  (phones, foldables, tablets).

## 6. App Store (first-time pass)

From the checklist kept since 2026-12-09:
- 4.8: Sign in with Apple next to Google (planned above).
- 5.1.1(v): account deletion in the app (Ayarlar, the two-step dialog).
- 5.1.1 and 5.1.2: privacy policy and terms linked in the app and the listing (#173);
  privacy labels match the policy; `PrivacyInfo.xcprivacy` declares the required-reason APIs
  (e.g. UserDefaults and file timestamps, as Expo modules declare them).
- 1.2: shared lists and compare links are user content others see: a "Bildir" action and a way
  to remove one's own links before launch (ARCHITECTURE.md §12).
- 3.1.1: no paid features at launch; when they come, only through in-app purchase (ADR 0014).
- 4.2: native value: offline map, camera documents, share sheet, haptics; not a web wrapper.
- Permission prompts (camera, photos) with clear purpose strings; the app works if they are
  denied.
- 44 pt taps, Dynamic Type, VoiceOver labels from the same i18n strings.

## 7. Tests

- Jest with React Native Testing Library for screens; the shared packages keep their tests.
- The moved hooks keep the web's tests (they move with them).
- End to end on a simulator with Maestro (free, open source) for the main journeys: mark a
  country, add a trip, add a document, sign in (manual with the real account).
- CI: typecheck, lint and unit tests for `apps/mobile`; simulator runs stay local at first.

## 8. Build order

Each step is one small PR.
1. `apps/mobile` with Expo Router, TypeScript strict and the monorepo wiring (Metro and pnpm);
   five empty tabs with the real tab bar; tokens and i18n; CI typecheck and tests.
2. `packages/app`: move the data hooks out of the web (web tests unchanged); the phone's storage
   adapter and the shared repository wiring in `packages/data`, tested.
3. Map tab.
4. Passport and the share card.
5. Trips and the workspace (documents on the file system).
6. Ayarlar, sign-in and sync.
7. Explore, country pages, lists.
8. Friends and deep links.
9. App Store preparation: icon, splash, privacy manifest and labels, screenshots, TestFlight.

## 9. What the product owner does (accounts and keys)

Nothing here needs a card from us; these are the owner's own accounts:
- An **Expo account** (free) for EAS Build; builds on the free plan are enough for TestFlight.
- The **Apple Developer** account (exists): an App ID, the bundle id, and Sign in with Apple
  enabled for it.
- **Google Cloud**: an iOS and an Android OAuth client for native Google sign-in, added to
  Supabase.

## 10. Open questions (draft answers)

1. **Bundle id:** `world.postcardsfrom.app` (from the domain; the name is not final, the id
   cannot change later).
2. **Minimum versions:** iOS 16 and Android 10 (most phones in use; Expo SDK supports them).
3. **v1 order:** Map, Passport, Trips and Ayarlar for the first TestFlight; Explore and Friends
   right after.
4. **Same time on both stores?** Yes (ADR 0010), but TestFlight first.
