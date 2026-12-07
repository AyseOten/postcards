# 0025: Passport stamps drawn in code

- Status: Accepted (2026-12-07, product owner's brief)
- Replaces the stamp look in Phase 1 spec §5.5 (tilted frames, then photo stamps).

## Decision

A passport stamp is drawn only in code (`PostageStamp`), with no outside images:

- **Shape:** a rectangular postage stamp with perforated edges (a CSS mask). No badge frames (oval, hexagon, shield).
- **Picture:** a one-color line drawing of the country's outline, made from our own map shapes (`getStampShape` in core, served as static SVGs at `/api/stamp/[code]` and painted through a mask). Places too small for an outline (drawn as dots on the map) show their country code. Under the picture are wavy lines.
- **Name** in the text color; coral is never text (ADR 0024).
- **Postmark:** round, with wavy cancel lines, in the corner. It shows the **first-visit year**, or the country code when there is none. A small house marks "Yaşadım".
- **Ink:** one of five token tones (coral, teal, navy, slate, sand), chosen from the country code, so a country always has the same ink. The dark theme uses the light versions.
- **States:**
  - not visited: faded grey, no postmark (the country detail);
  - visited: in color;
  - rare country: a thin gold edge (`rareEdge` token).
  - Rare countries are a hand-made draft list in core (`RARE_COUNTRIES`: small, remote island states and hard-to-reach countries), to be checked against UN Tourism arrival figures before launch.
- **Layout:** tapping a stamp opens the country detail. Three stamps across a phone (the brief said two; the product owner found them too big, 2026-12-07). The album shows the newest ten first (nine on a phone), with "Tüm damgaları göster".
- **Later drawings:** `STAMP_ILLUSTRATIONS` maps a country code to a hand-made one-color SVG. A country without one gets the outline.

## No religious or political symbols

Stamps never carry crosses, crescents, crowns, coats of arms or any emblem other than the flag. A drawing added to `STAMP_ILLUSTRATIONS` follows the same rule.

**Why:** the app is global, and a stamp should celebrate a trip, not take a side.

## Consequences

- No image licences to track for stamps: the outlines come from Natural Earth (public domain) through our own map data.
- A stamp costs one small cached SVG per country the user has been to.
