# 0006 – Map geometry

- **Status:** accepted
- **Date:** 2026-12-04

## Context

SPEC.md §4 asks for map geometry from `world-atlas` (countries-110m), with numeric → alpha-2 mapping, projected with d3-geo in `packages/core`. The map must work on a 360px phone with Lighthouse Performance ≥ 90 (SPEC.md §7). ADR 0005 decided how Northern Cyprus, Somaliland, Kosovo, territories, Western Sahara, small countries and Antarctica appear.

## Decision

1. **Pre-generated paths.** `packages/core/scripts/generate-map.mjs` projects the shapes once with d3-geo and writes SVG path strings to `src/map/map.generated.ts`.
   - The app ships no d3 and no TopoJSON, and does no projection work at runtime.
   - Zoom and pan scale the SVG viewBox, which needs no re-projection.
   - `world-atlas`, `d3-geo` and `topojson-client` are dev dependencies only.
2. **Natural Earth projection** (`geoNaturalEarth1`), fitted to the whole globe, 1000 units wide (viewBox 1000×520).
   - Shapes look familiar, and Europe is a little larger than with an equal-area projection. That makes European countries easier to tap on phones.
3. **Antarctica is shown in full,** because it is markable (ADR 0005).
4. **Every shape is classified on purpose.**
   - Generation fails if a 110m shape is neither a markable place nor listed in `map-config.ts` as a territory or disputed area.
   - Shapes without a numeric id are mapped by their dataset feature name in `SHAPES_WITHOUT_ID`: N. Cyprus → XN, Kosovo → XK, Somaliland → SO (merged into one Somalia shape). This is a fixed table for one dataset, not name matching of user input.
5. **Small countries are dots.** The 29 markable countries without a 110m shape get a dot at the centroid of their 50m shape. Tuvalu, which has no 50m shape either, uses hand coordinates (`DOT_COORDINATES`).
   - **Dots look like the shapes in every state.** An unmarked dot is drawn exactly like unmarked land: the land color, with no outline. A marked dot uses that status's fill and outline, exactly like a marked country.
   - Reason: in review, red dots and then outlined dots both read as already marked.
   - Trade-off: unmarked dots are faint on the ocean (land/ocean 1.2:1), like unmarked shapes. This is accepted for the same reason as in ADR 0004: these countries can also be found and marked through search and lists (SPEC.md §5.3), and a dot gets a visible outline once it is marked or focused.
6. **Coordinates are rounded to 1 decimal.** This roughly halves the file and is invisible at screen size. A test keeps the path data under 140 KB.
7. **A review preview** (`docs/design/map-preview.svg`) is generated with the data.

The test script checks both generated files with `--check`, so a hand edit or an outdated file fails CI.

## Consequences

- Phase 1 renders `getMapShapes()` / `getMapDots()` in an `<svg viewBox>`. Colors come from the status tokens (pastel fill, contrast outline; ADR 0004).
- The European micro-states (MC, SM, VA, LI, AD) are close together at world zoom. The map UI needs zoom, and search/lists as an alternative (SPEC.md §5.3).
- v0.2 city pins will need projecting coordinates at runtime. Then `d3-geo` becomes a runtime dependency of `packages/core`, with the same projection settings from `map-config.ts`.
- Changing the projection, precision or classification means editing `map-config.ts` and running `pnpm --filter @postcards/core generate:map`.
