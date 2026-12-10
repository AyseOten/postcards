# apps/mobile

The phone app (Phase 6, `docs/specs/phase-6-mobile.md`, ADR 0035): Expo SDK 58, Expo Router,
React Native. It shares `@postcards/core`, `@postcards/i18n` and `@postcards/tokens` with the
web; no secrets are in the app.

## Run it on your phone

1. Install **Expo Go** from the App Store or Google Play (free).
2. From the repo root: `npx -y pnpm@12.21.0 --filter @postcards/mobile dev`
3. Scan the QR code in the terminal with the camera (iPhone) or with Expo Go (Android). The
   phone and the computer must be on the same Wi-Fi.

## Checks

- `pnpm --filter @postcards/mobile test`: screens with React Native Testing Library.
- `pnpm --filter @postcards/mobile typecheck` and `lint` (the same UI rules as the web).
- `npx expo install --check` inside `apps/mobile`: every native package matches SDK 58.
