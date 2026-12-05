# 0017 – Globe view

- **Status:** accepted
- **Date:** 2026-12-05

## Context

The user asked for a 3D globe next to the flat map. Seeing your marks on a turning globe is more personal and more fun than a flat map, and it is a common reason people share travel maps. The flat map (ADR 0006) is projected ahead of time into SVG paths, so it cannot turn.

## Decision

1. **A "Düz | Küre" switch** in the map's top corner. Both views use the same places, colors, taps, menu, undo and legend. The globe is an SVG `<g>` of paths with `data-code`, exactly like the flat map, so `MapView` handles clicks and status styles for both without changes.
2. **Orthographic projection with d3-geo on the client.**
   - `packages/core/src/globe` exposes `projectGlobe(view)`, `rotateBy` and `zoomGlobe`. These are pure functions and are tested.
   - Only the near side is drawn (clipped at 90°). Small countries are dots, shown only when they face the viewer.
   - Drag turns the globe (latitude limited to ±80° so it never flips). Wheel, pinch and the buttons zoom 1×–6×. "Başa dön" turns back to Türkiye.
   - Redraws are batched to one per animation frame.
3. **Data.** `scripts/generate-map.mjs` also writes `globe.generated.ts`: the same 110m shapes as longitude/latitude, rounded to 0.1° (~11 km, below the 110m data's own accuracy).
   - Rounding can turn a tiny ring inside out, which would paint the whole far side. The generator detects such rings (area > half the sphere) and reverses them, and a test checks that the far side stays empty.
   - The file is about 140 KB (about 40 KB gzipped).
4. **Loaded only when opened.**
   - The globe is a separate entry point, `@postcards/core/globe`, imported with `next/dynamic` (no SSR). Visitors who never open the globe download nothing extra.
   - While it loads, a dashed circle turns.
5. **Dependencies.**
   - `d3-geo` moves from a dev dependency of `core` (used only by the generator) to a runtime dependency. It is already in the lockfile, ISC licensed and pure JS, and works on web, mobile and server.
   - `@types/d3-geo` is added as a dev dependency for TypeScript.
   - In Jest, d3-geo and d3-array are mapped to their UMD builds (`jest.d3.cjs`), because they ship only ES modules.
6. **Motion.** The globe spins in from the west to Türkiye when opened and when "Başa dön" is pressed. With reduced motion it appears in place.
7. **Not now.** Auto-rotation, a 3D WebGL globe (three.js, about 600 KB) and city pins on the globe are out of scope. Pins arrive with cities in Phase 2 (ADR 0011).

## Consequences

- One more view to keep in sync, but it shares every interaction with the flat map through `data-code`.
- The mobile app can use the same `projectGlobe` with react-native-svg.
- The choice of view is kept for the session only; remembering it is a small follow-up through `PreferencesRepository`.
