# 0018 – Status colors: coral, teal and sand

- **Status:** accepted
- **Date:** 2026-12-05
- **Replaces:** the status fills in ADR 0003 and ADR 0004 (blue for lived, ochre for wishlist).

## Context

Design feedback: "Gittim" should be the strongest color, "Yaşadım" its dark shade, and "İstiyorum" a light tint with a striped pattern. It should be checked against WCAG and color-blindness simulation. Three unrelated hues (terracotta, blue, ochre) made the map busy, and lived/visited are both "been there".

## Decision

A first try with one terracotta family (visited, darker lived, light wishlist) looked muddy on the map, and the dark lived shade drowned out visited. The user rejected it on 2026-12-05.

1. **Three hues that go together:**
   - visited: coral `#E07A5F`, the brand color and the strongest;
   - lived: deep teal `#2E9A8E` (home, calm);
   - wishlist: sand `#F6D57E` in light mode and `#8C7334` in dark mode.
2. **No pattern.** A hatch on the wishlist was tried and dropped at the user's request (2026-12-05): the three hues are far enough apart on their own (below), and status is always written as text in the legend, lists and menu (WCAG SC 1.4.1).
3. **Outlines carry the contrast.** Each status has its own outline, at least 3:1 against land and sea (4.3:1 or more in practice). Selected tiles use the page background on the outline color, at least 6:1.
4. **Color blindness is tested.**
   - `packages/tokens/src/vision.ts` simulates protanopia, deuteranopia and tritanopia (Machado et al. 2009) and measures CIE76 ΔE.
   - A test requires ΔE > 12 between any two status fills and ΔE > 10 between a fill and land, in every simulation and both themes. The lowest values today are 14.7 between statuses (visited and wishlist, deuteranopia, dark mode) and 20.8 against land.
   - The table is in `docs/design/tokens-contrast.md`.
5. **Small islands and countries** get thinner outlines when marked (0.75px instead of 1.5px; selected 2px instead of 3px). Otherwise the outline hides the fill. The generator marks a shape as small when its bounding box is below `SMALL_SHAPE_AREA` (35 shapes, e.g. Luxembourg, Cyprus, Jamaica).

## Consequences

- Teal also tints the Schengen chip and the world ring.
- A new status color must pass the same tests before it can ship.
