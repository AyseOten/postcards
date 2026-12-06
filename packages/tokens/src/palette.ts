import type { Hex } from './color';

/**
 * Raw colors from docs/design/design-system/DESIGN.md ("Postcards Warm Pastel").
 * Components never use these directly; they use the semantic theme tokens in themes.ts.
 *
 * Roles (ADR 0003, ADR 0004):
 * - dark tones: buttons, text and accents
 * - pastel tones: map status fills and tinted surfaces
 * Values marked "adjusted" differ from DESIGN.md to meet WCAG AA.
 */
export const palette = {
  // Dark tones (DESIGN.md front matter).
  terracottaDeep: '#9A442D', // primary
  aegeanDeep: '#116588', // secondary
  ochreDeep: '#8E4E14', // tertiary

  // Pastel tones (DESIGN.md prose: travel states).
  terracotta: '#E07A5F', // visited
  mediterraneanSky: '#3D84A8', // lived
  warmOchre: '#F4A261', // was wishlist; kept for accents

  // Status colors (ADR 0018): coral visited, deep teal lived, sand wishlist.
  seaTeal: '#2E9A8E', // lived fill
  tealInk: '#0F5F57', // lived outline and chip text (light)
  tealLight: '#8FE0D5', // lived outline and chip text (dark)
  sand: '#F6D57E', // wishlist fill (light)
  sandInk: '#8A6414', // wishlist outline and chip text (light)
  sandDark: '#8C7334', // wishlist fill (dark)
  sandLight: '#F2CF7A', // wishlist outline and chip text (dark)

  // Compare map (SPEC.md §5.12): violet marks the places only the friend has been to.
  violet: '#8E6BC2', // "only them" fill (light)
  violetInk: '#5E3F8F', // "only them" outline (light)
  violetDark: '#9B7BD0', // "only them" fill (dark)
  violetLight: '#C9B3F0', // "only them" outline (dark)

  // Light tints for dark mode (DESIGN.md front matter: inverse / fixed-dim).
  terracottaLight: '#FFB4A1', // inverse-primary
  aegeanLight: '#8BCFF6', // secondary-fixed-dim
  ochreLight: '#FFB780', // tertiary-fixed-dim

  // Light neutrals (DESIGN.md prose).
  creamPaper: '#FAF8F5',
  white: '#FFFFFF',
  creamMuted: '#F5F1EB',
  stoneBorder: '#ECE7DF',
  stoneLand: '#E8E2D9',
  seaMist: '#DCEAEE', // added: ocean, so the map reads as a map (2026-12-05 design pass)
  seaLine: '#C5DCE3', // added: 10° grid lines on the ocean
  parchmentLand: '#F5F0E8', // added: unmarked land on the sea-mist ocean
  stoneLine: '#CFC5B8', // added: borders between unmarked countries
  stoneUnavailable: '#CFC8BE', // added: territories and disputed areas on the map (grey)
  stoneControl: '#8E8378', // added: form control outline, 3:1
  warmCharcoal: '#2D2621',
  inkTaupe: '#70655B',
  inkPlaceholder: '#74695F', // adjusted from #9C9186 (3.08:1 on white)

  // Dark neutrals (DESIGN.md prose).
  midnightKraft: '#181614',
  sepiaCard: '#221F1C',
  sepiaMuted: '#2B2723',
  weatheredBorder: '#342F2A',
  weatheredLand: '#3A342D',
  deepSea: '#14222A', // added: ocean in dark mode
  deepSeaLine: '#1E313B', // added: grid lines in dark mode
  weatheredUnavailable: '#2A2622', // added: territories and disputed areas on the map (grey)
  weatheredControl: '#857A70', // added: form control outline, 3:1
  creamIvory: '#F3EEE8',
  softHaze: '#A3988F',
  hazePlaceholder: '#9C9186',
} as const satisfies Record<string, Hex>;
