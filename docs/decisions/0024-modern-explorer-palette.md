# 0024: "Modern Explorer" colors

- Status: Accepted (2026-12-07, product owner's brief)
- Replaces the colors (not the roles) of ADR 0003, ADR 0004 and ADR 0018. The warm terracotta palette stays in git history.

## Context

The product owner found the terracotta main color everywhere tiring, the pastel cards too colorful, and the look too close to a similar App Store app. They asked for a modern, premium, global travel-tech look with controlled color.

## Decision

All values live in `packages/tokens` (web now, mobile later); components never hold color values.

| Role | Light | Dark |
|---|---|---|
| Primary (navigation, headings, main actions) | Deep navy `#183B56` | Button `#2F6191`, text accents `#9CC0E4` |
| Background / surface / surface secondary | `#F6F8FB` / `#FFFFFF` / `#E8EEF4` | `#0E1621` / `#16212E` / `#1F2C3B` |
| Text / text secondary | `#243447` / `#5A6A7C` | `#E6EDF5` / `#A3B1C2` |
| Border | `#E2E8F0` | `#2A3848` |
| Accent | Coral `#F27A65` | `#F4A090` |
| Success, visited | Teal `#147D78` | `#2AA79F` |

- **Text secondary is `#5A6A7C`,** not `#687789` from the brief, because `#687789` does not reach AA (4.5:1) on the light grounds.
- **Coral is never text, and never the ground of white text.** It is only used for icons, dots, lines and small highlights. A coral-ground element uses `#243447` text. A test enforces this.
- **Map:**
  - Gittim is teal `#147D78`;
  - Yaşadım is navy blue `#264F80` (dark `#3F6FA8`). The brief asked for a darker teal, but on the map it was too close to Gittim (product owner, 2026-12-07); the blue differs in hue and lightness, so it also stays apart under tritanopia;
  - İstiyorum is light coral. The brief asked for a stripe pattern too; the product owner did not want stripes on the map (2026-12-07). Color is still not the only signal: the legend, the filter chips and the status menu name each status, and the three fills stay apart under color blindness (tested);
  - unvisited countries use surface secondary.
  - The legend and filters use the same tokens.
- **Compare map:** both of you are teal, only you slate, only them sand, and both want to go light coral.
- **Stamp inks:** five tones from the system (coral, teal, navy, slate, sand). The token keys keep their old names (blush, sage, sky, lilac, honey), so component code does not change.

Both themes are checked in `packages/tokens`:
- every text pair passes AA;
- map outlines and controls reach 3:1;
- the status and compare groups stay apart under protanopia, deuteranopia and tritanopia.

The results are in `docs/design/tokens-contrast.md`.

## Consequences

- One token PR first, then one PR per screen to fix hierarchy, spacing and component consistency (product owner's request).
- The share cards, link previews, app icon and manifest follow the tokens automatically.

## Screens (2026-12-07)

The old pastel "blush" tone (now coral) was still used as text and wide backgrounds:
- the share pill;
- the list tab count;
- the route card;
- the "+ Ekle" pills;
- the badges.

These now use navy (`--stamp-sky-*`, or the primary for the share action). Coral stays in icons only (rules and fines, favourites).
