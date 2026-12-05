# 0009 – Map UI

- **Status:** accepted
- **Date:** 2026-12-04

## Context

SPEC.md §5.1: an SVG world map where the user taps a country and picks Gittim, Yaşadım or Gitmek istiyorum (or removes the mark); status colors and a legend; keyboard access; zoom. The app opens on the map (ADR 0003). The map data is 127 KB (ADR 0006), and Lighthouse Performance must be ≥ 90.

## Decision

1. **Server-rendered SVG, small client layer.**
   - `WorldMap` is a server component that outputs the shapes and dots as SVG with `data-code` and `data-kind`.
   - `MapView` (client) wraps it. It handles every click with one listener (event delegation on `data-code`) and colors marked places with a small generated `<style>` block (`statusStyles`). The SVG itself never re-renders.
   - The client gets only a code → name/kind table, not the geometry. The path data is in the HTML (106 KB gzip for the whole page) and not in the JavaScript bundle (verified on the build output).
2. **Default map styles use `:where()`.** This keeps their specificity at zero, so the per-country status rules always win.
   - A browser check found that the defaults had overridden the status colors. jsdom does not apply CSS modules, so unit tests could not catch this.
3. **Status panel.** A card below the map on phones, so the map stays visible while choosing (the design in `docs/design/mobile/map`; most visitors come from Instagram on a phone). A side panel over the map from 768px. It has three status buttons side by side with icons (`aria-pressed`, short label "İstiyorum" per ADR 0003), "Kaldır" when the place is marked, and close (also Escape).
   - **One tap, no remove button:** choosing a status closes the card. Tapping the selected status again removes the mark. Every change shows "Japonya · Gittim  [Geri al]" for 5 seconds; undo puts back the earlier mark with its year and note. The timer pauses while the toast is hovered or focused.
   - The legend chips with counts sit above the map, and a hint on the map says "Ülkelere dokunarak durumu değiştir".
4. **Optimistic saving.** The color changes at once, the mark is saved through `MarksRepository`, and if saving fails the change is rolled back with a message.
5. **Mark dates when the status changes** (`nextMark` in core):
   - Switching between visited and lived keeps `createdAt`, so the stamp keeps its date.
   - Moving between the wishlist and visited/lived starts a new date.
   - The first-visit year and note are kept.
6. **Territories and Western Sahara** show a short note instead of the panel: "Grönland · Danimarka toprağı · işaretlenemez". The sentence avoids Turkish case suffixes, so it reads correctly for every name.
7. **Small countries** have an invisible 10-unit hit circle around the dot, to make tapping easier.
8. **Two PRs.** This one (3a) covers showing, tapping, marking and the legend. Keyboard navigation (one Tab stop, arrow keys between countries, Enter opens the panel) and zoom/pan come in 3b.

## Consequences

- Until 3b, the map can only be operated by pointer or touch. Search and lists (SPEC.md §5.3) are the other non-pointer way to mark places.
- The HTML carries the path data twice (HTML and the React Server Components payload). If Lighthouse shows this matters, the paths can move to a cached static file.
- The country shapes are small on a 360px phone; 3b's zoom addresses this.
- CSS behavior can only be checked in a real browser. An end-to-end test (e.g. Playwright) is worth adding before release.
