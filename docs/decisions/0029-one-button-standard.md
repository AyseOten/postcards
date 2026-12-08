# 0029. One button standard and a danger color

Date: 2026-12-08 · Status: accepted

## Context
The product owner compared the account card with "Kartını paylaş" and asked for one standard for every button. The app had grown its buttons one screen at a time:
- visible heights: 32, 36, 40 and 44 px;
- shapes: pills (radius-full) and rounded squares (radius-md);
- quiet buttons: some with a grey outline, which the product owner had already asked to remove from inputs.

"Hesabımı sil" used the "İstiyorum" outline color, so it looked neither important nor dangerous.

## Decision
- **One shared module:** `apps/web/components/ui/Button.module.css`. Each screen's action buttons pull it in with CSS Modules `composes`, so the markup stays the same and the look lives in one file.
- **Size and shape:**
  - 40 px visible and 44 px to tap (an `::after` extends the target);
  - `radius-md`;
  - label-md text in strong weight.
- **Four kinds:**
  - `primary`: navy, the main action, one per group.
  - `tonal`: a tinted ground with no outline, for every other action. On an already tinted card (the account invitation) it sits on white.
  - `danger`: red, only for removing something that cannot come back.
  - Sign-in providers (account card only):
    - Google: the neutral button with the colored G, as Google's branding guidelines ask. The G is kept as a static SVG file, because brand colors are not theme tokens.
    - Apple: a solid button, dark on light and light on dark.
- **New tokens:** `danger` and `onDanger`.
  - Light theme: `#B42318`; dark theme: `#C8392E`, both with white text.
  - Contrast, in the contrast report: 6.57:1 (light) and 5.15:1 (dark) for the text, and at least 3:1 against the surface.
  - Red, never coral: coral stays an accent.
- **Not included:** chips, filters, segmented toggles, tabs, stamps, icon-only buttons, the small row actions inside lists (Düzenle, Sil, "+ Ekle") and the undo toast. They keep their own compact shapes.

## Consequences
- A new action button composes `primary`, `tonal` or `danger` instead of writing its own size and colors.
- The add bar on the lists panel grew from 36 to 40 px, so its field matches the button.
- The icon circle on "Kartını paylaş" is gone; the icon sits plain, like on every other button.
