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

  // "Modern Explorer" (2026-12-07, product owner's brief, ADR 0024). Light theme.
  deepNavy: '#183B56', // primary: navigation, headings, main actions
  explorerBg: '#F6F8FB', // page background
  surfaceSecondary: '#E8EEF4', // muted surfaces; unvisited countries on the map
  explorerBorder: '#E2E8F0',
  explorerText: '#243447', // text primary
  explorerTextSecondary: '#5A6A7C', // text secondary (#687789 in the brief fails AA on light grounds)
  explorerControl: '#7A8899', // form control outline, 3:1 on white
  coral: '#F27A65', // accent: icons, dots, lines, small highlights; never text or a white-text ground
  coralLight: '#F9B9AC', // "İstiyorum" fill (with stripes on the map)
  coralInk: '#A9402D', // coral lines that must reach 3:1 (map outline); not used for text
  coralPaper: '#FDEEEA', // coral-tinted surface
  teal: '#147D78', // success / visited
  tealDeep: '#0D5552', // visited outline; "Yaşadım" fill
  tealDarker: '#073735', // "Yaşadım" outline
  tealPaper: '#E3F2F1',
  slate: '#4F6D8F', // extra tone 1: compare "only you", stamp ink
  livedBlue: '#264F80', // "Yaşadım" fill: navy blue, far from teal in hue and lightness (2026-12-07)
  livedInk: '#132F4A', // "Yaşadım" outline and chip text
  livedBlueNight: '#5A8AC6', // "Yaşadım" fill on dark (lighter 2026-12-10: it sank into the dark land)
  livedLineNight: '#C9DCF2', // "Yaşadım" outline on dark
  slatePaper: '#E7EDF4',
  sandPaper: '#FBF1D9',
  mapSea: '#D6E2EE', // ocean
  mapSeaLine: '#C3D3E3', // 10° grid
  mapLandLine: '#B9C6D4', // borders between unvisited countries
  mapUnavailable: '#C5CED9', // territories and disputed areas
  gold: '#B8912F', // thin edge of a rare stamp
  dangerRed: '#B42318', // destructive actions (delete account); white text on it
  scrim: '#05090E', // behind a sheet or dialog, used see-through (2026-12-11)

  // "Modern Explorer", dark theme.
  nightBg: '#0E1621',
  nightSurface: '#16212E',
  nightSurfaceSecondary: '#1F2C3B',
  nightBorder: '#2A3848',
  nightControl: '#7D8B9C',
  nightText: '#E6EDF5',
  nightTextSecondary: '#A3B1C2',
  navyLight: '#9CC0E4', // navy on dark grounds (accent text, focus)
  navyButton: '#2F6191', // buttons on dark grounds, white text
  coralSoft: '#F4A090', // coral on dark grounds (lines, dots)
  coralNightFill: '#E98D7C',
  tealBright: '#2AA79F', // visited fill on dark
  tealPale: '#8EDBD4', // visited outline / text on dark
  tealNight: '#16706B', // "Yaşadım" fill on dark
  tealNightLine: '#C4EEEA', // "Yaşadım" outline on dark
  slateLight: '#A9C0DB',
  sandSoft: '#E8C877',
  nightSea: '#0B1622',
  nightSeaLine: '#172636',
  nightLand: '#243243',
  nightUnavailable: '#1B2633',
  goldLight: '#D9B85C',
  dangerNight: '#C8392E', // destructive actions on dark grounds; white text on it
  dangerTextNight: '#F2877A', // red text on dark grounds (delete account as a text button)
} as const satisfies Record<string, Hex>;
