# 0035. The mobile app shares the data layer and the React logic; only screens are new

Date: 2026-12-10 · Status: accepted (#174); storage amended in step 2, see below

## Context
Phase 6 adds an Expo app (ARCHITECTURE.md §2). The web already has pure rules in
`packages/core`, repositories, an outbox and a sync engine in `packages/data`, texts and tokens.
The local repositories read and write through a small synchronous `KeyValueStorage`
(`localStorage` on the web). The data hooks and the sync provider live in `apps/web` but use
no DOM. Documents use IndexedDB.

## Decision
- **Storage:** Expo's SQLite key–value store (`expo-sqlite/kv-store`) behind
  `KeyValueStorage`. It reads and writes synchronously like `localStorage`, so every local
  repository, the outbox and the sync engine run on the phone unchanged, with the same keys.
  (First written as `react-native-mmkv`; see the amendment.)
- **React logic:** a new `packages/app` holds the data hooks, `useDataVersion` and the sync
  provider's logic, moved out of `apps/web`; both apps import them. It may import React but
  no DOM or React Native APIs.
- **Documents:** a file-system implementation of `DocumentsRepository` (expo-file-system),
  same interface, still device only.
- **Sign-in:** native Google and Apple sign-in, then Supabase `signInWithIdToken`; sessions in
  secure storage.
- **Server routes:** the app calls the web's `/api/weather` and `/api/rates` instead of the
  outside services, so keys, User-Agents and caches stay on our server.

## Alternatives considered
- **AsyncStorage.** The usual React Native store, but asynchronous: every local repository and
  the sync engine would need a second, async code path.
- **SQLite (expo-sqlite) now.** Better for very large data and queries, but the data is small
  (hundreds of records) and the repositories are already written for a key–value store; it can
  come later behind the same interfaces.
- **A web view wrapper.** Fast to ship, but fails App Store 4.2 (minimum functionality) and
  gives a poor offline map.

## Consequences
- One data layer and one sync behaviour on both platforms; a bug fixed once is fixed twice.
- Moving the hooks is a refactor of the web first; the web's tests guard it.
- New dependencies for `apps/mobile` (each with its reason in its PR): expo and expo-router,
  expo-sqlite, react-native-svg, react-native-gesture-handler, react-native-reanimated,
  expo-secure-store, expo-apple-authentication, a native Google sign-in module,
  expo-file-system, expo-document-picker, expo-image-picker, expo-sharing,
  react-native-view-shot.

## Amendment (2026-12-10, step 2): SQLite key–value store instead of MMKV
`react-native-mmkv` 4 is a native (Nitro) module that Expo Go does not include, so the product
owner could not try the app on a phone without a development build, which needs EAS builds and,
for an iPhone, a registered device. `expo-sqlite/kv-store` is in Expo Go, is synchronous like
MMKV, and keeps the data in SQLite on the device. The repositories see only `KeyValueStorage`,
so switching back to MMKV later changes one file (`apps/mobile/src/repositories.ts`).

Also in step 2:
- The repository wiring (notes migration, outbox, account tables) is one function,
  `createLocalRepositories`, used by both apps, so the phone cannot drift from the web.
- `packages/app` imports `react` from its own folder, which pnpm links to the web's React. The
  phone's Metro and Jest configs force the one React that React Native ships with; without it
  the shared hooks fail with "Invalid hook call" (checked in a test).
