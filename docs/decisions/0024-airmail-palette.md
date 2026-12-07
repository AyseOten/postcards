# 0024: "Airmail" palette (trial)

- Status: Proposed (trial, 2026-12-07)
- Replaces the colors (not the roles) of ADR 0003, ADR 0004 and ADR 0018.

## Context

The product owner found an App Store app with a similar look: a painted map, warm yellow and brown tones, medals. Warm terracotta and sand had become the common language of travel-map apps. Our name is Postcards, so the look should come from post: postcard paper, stamp ink and the airmail envelope.

## Decision

Try an "airmail" palette, in `packages/tokens` only. Components keep using the same semantic tokens.

- **Paper:** postcard cream background (`#F8F5EE`), white cards, cool ink-navy text.
- **Primary:** stamp-ink blue (`#1F3F78`) for buttons and focus.
- **Accent:** post-box red for accent text and "Gittim" (`#E0574A` fill, `#B02E25` outline).
- **Statuses:** red for visited, airmail blue for lived (`#4A78C2`), mustard for want to go (`#EFC24F`). The red and blue are the stripes of an airmail envelope.
- **Compare map:** "only them" turns from violet to teal, because blue and violet were too close for protanopia.
- **Dark theme:** a night-navy version with the same hues.

Every text pair passes WCAG AA. Every map pair keeps 3:1, and the status and compare colors stay apart under the three common kinds of color blindness. All of this is tested in `packages/tokens` and reported in `docs/design/tokens-contrast.md`.

## Consequences

- Reversible: the change is two token files, and the old palette is in git history.
- The share cards, link previews, app icon and manifest use the tokens, so they follow.
- If the trial is kept, the next step is the stamp album: perforated stamps with a dated postmark instead of medals (product owner, 2026-12-07).
