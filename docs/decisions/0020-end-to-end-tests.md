# 0020 – End-to-end tests with Playwright

- **Status:** accepted
- **Date:** 2026-12-06

## Context

Unit and component tests (Jest + React Testing Library in jsdom) cover the rules and the screens, but jsdom has no layout, no CSS, no real touch and no canvas. ADR 0009 already said an end-to-end test was worth adding before release.

The first phone test proved it. With the status menu open, a tap elsewhere on the map closed the menu and also marked the country under the finger. Every component test passed, because the bug lived in the order of real pointer events.

## Decision

1. **Playwright** (`@playwright/test`, Apache-2.0) runs end-to-end tests in `apps/web/e2e/` against the production build (`next start`).
2. **Two projects:** a phone (Pixel 7: touch, small screen) and a desktop (1280×800, mouse). Every test runs on both.
3. **Chromium only for now.** WebKit (Safari) can be added later; it costs CI time and needs more system packages.
4. **CI:** after lint, unit tests and build, the CI job installs Chromium and runs `pnpm --filter @postcards/web e2e`. A failing end-to-end test fails the PR.
5. **What belongs here:** the flows a person does, and what only a real browser shows:
   - tap → menu → mark → reload → undo;
   - a tap that closes the menu marks nothing;
   - names appear on zoom;
   - celebration → share card (a real PNG drawn on canvas);
   - compare link from one device to another, with its preview image;
   - no sideways scroll on any page.

   Rules and edge cases stay in fast unit tests.
6. **Locally:** `pnpm build`, then `pnpm --filter @postcards/web e2e`. A running `next start` on port 3200 is reused.

## Consequences

- Bugs in real pointer and touch handling, CSS and canvas are caught before a tester finds them. Before adding these tests, the "closing tap marks a country" bug was put back on purpose; three tests failed.
- CI takes about one to two minutes longer.
- Test names describe behaviour in the same words as SPEC.md, so a failure reads like a broken requirement.
