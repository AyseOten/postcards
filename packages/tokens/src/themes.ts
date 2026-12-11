import { mix, type Hex } from './color';
import { palette as p } from './palette';

export const THEMES = ['light', 'dark'] as const;
export type ThemeName = (typeof THEMES)[number];

export const STATUS_KEYS = ['visited', 'lived', 'wishlist'] as const;
export type StatusKey = (typeof STATUS_KEYS)[number];

/** The four groups on the compare map (SPEC.md §5.12). */
export const COMPARE_KEYS = ['both', 'me', 'them', 'together'] as const;
export type CompareKey = (typeof COMPARE_KEYS)[number];

/**
 * Pastel inks for passport stamps (2026-12-07: one strong color everywhere tired the eyes).
 * Each stamp gets one by its country code, like ink pads of different colors.
 */
export const STAMP_INKS = ['blush', 'sage', 'sky', 'lilac', 'honey'] as const;
export type StampInkKey = (typeof STAMP_INKS)[number];

/** A stamp ink: a pastel paper behind the stamp and an ink for its text and frame (4.5:1). */
export interface StampInk {
  paper: Hex;
  ink: Hex;
}

/** A compare group on the map: fill (decorative) and outline (3:1 against land and ocean). */
export interface CompareColors {
  mapFill: Hex;
  mapStroke: Hex;
}

export interface StatusColors {
  /** Pastel fill of a marked country on the map. No contrast requirement (decorative). */
  mapFill: Hex;
  /** Outline of a marked country; carries the 3:1 non-text contrast against land and ocean. */
  mapStroke: Hex;
  /** Background of the status chip / legend swatch (pastel tinted surface). */
  chipBackground: Hex;
  /** Text and icon on the status chip. */
  chipText: Hex;
}

export interface ThemeColors {
  background: Hex;
  surface: Hex;
  surfaceMuted: Hex;
  border: Hex;
  controlBorder: Hex;
  text: Hex;
  textMuted: Hex;
  textPlaceholder: Hex;
  accentText: Hex;
  secondaryText: Hex;
  primary: Hex;
  onPrimary: Hex;
  secondary: Hex;
  onSecondary: Hex;
  /** Destructive actions only (delete the account). Red, never coral (coral is an accent). */
  danger: Hex;
  onDanger: Hex;
  /** Red text for a destructive text button (4.5:1 on the surface). */
  dangerText: Hex;
  focusRing: Hex;
  mapOcean: Hex;
  mapLand: Hex;
  mapLandBorder: Hex;
  /** 10° grid lines on the ocean. Decorative. */
  mapGraticule: Hex;
  /** Territories and disputed areas: drawn, but not markable (ADR 0005). */
  mapUnavailable: Hex;
  /** The thin gold edge of a rare country's stamp (ADR 0025). Decorative. */
  rareEdge: Hex;
  /** Darkens the page behind a sheet or dialog; drawn see-through, the same in both themes. */
  scrim: Hex;
}

export interface Theme {
  colors: ThemeColors;
  status: Record<StatusKey, StatusColors>;
  /**
   * Compare map groups: both of you (teal), only you (coral), only them (violet), both want to
   * go (sand). Same hues as the statuses where the meaning matches: "been" and "want".
   */
  compare: Record<CompareKey, CompareColors>;
  stamp: Record<StampInkKey, StampInk>;
  /** CSS box-shadow values for the three elevation levels in DESIGN.md. */
  elevation: { level1: string; level2: string; level3: string };
}

/*
 * "Modern Explorer" (2026-12-07, ADR 0024): neutral cool surfaces, deep navy for navigation,
 * headings and main actions, teal for visited and done, coral only in small accents. The map
 * statuses: Gittim teal, Yaşadım navy blue (a darker teal was too close to Gittim, product owner
 * 2026-12-07), İstiyorum light coral (with stripes on the map, for color blindness). Stamp ink keys keep their old names (blush, sage, sky, lilac, honey); their
 * colors are now coral, teal, navy, slate and sand.
 */
const light: Theme = {
  colors: {
    background: p.explorerBg,
    surface: p.white,
    surfaceMuted: p.surfaceSecondary,
    border: p.explorerBorder,
    controlBorder: p.explorerControl,
    text: p.explorerText,
    textMuted: p.explorerTextSecondary,
    textPlaceholder: p.explorerTextSecondary,
    accentText: p.deepNavy,
    secondaryText: p.teal,
    primary: p.deepNavy,
    onPrimary: p.white,
    secondary: p.teal,
    onSecondary: p.white,
    danger: p.dangerRed,
    dangerText: p.dangerRed,
    onDanger: p.white,
    focusRing: p.deepNavy,
    mapOcean: p.mapSea,
    mapLand: p.surfaceSecondary,
    mapLandBorder: p.mapLandLine,
    mapGraticule: p.mapSeaLine,
    mapUnavailable: p.mapUnavailable,
    rareEdge: p.gold,
    scrim: p.scrim,
  },
  status: {
    visited: {
      mapFill: p.teal,
      mapStroke: p.tealDeep,
      chipBackground: p.tealPaper,
      chipText: p.tealDeep,
    },
    lived: {
      mapFill: p.livedBlue,
      mapStroke: p.livedInk,
      chipBackground: mix(p.livedBlue, p.white, 0.12),
      chipText: p.livedInk,
    },
    wishlist: {
      mapFill: p.coralLight,
      mapStroke: p.coralInk,
      chipBackground: p.coralPaper,
      // Coral is never text (ADR 0024): the chip text is the primary text color.
      chipText: p.explorerText,
    },
  },
  compare: {
    both: { mapFill: p.teal, mapStroke: p.tealDeep },
    // Stitch design (2026-12-08): only you navy, only your friend grey (light enough to stay
    // apart from navy and teal in the colour-blindness checks).
    me: { mapFill: p.deepNavy, mapStroke: p.livedInk },
    them: { mapFill: mix(p.explorerControl, p.white, 0.4), mapStroke: p.explorerTextSecondary },
    together: { mapFill: p.coralLight, mapStroke: p.coralInk },
  },
  stamp: {
    blush: { paper: p.coralPaper, ink: p.coralInk },
    sage: { paper: p.tealPaper, ink: p.tealDeep },
    sky: { paper: mix(p.deepNavy, p.white, 0.08), ink: p.deepNavy },
    lilac: { paper: p.slatePaper, ink: mix(p.slate, p.deepNavy, 0.5) },
    honey: { paper: p.sandPaper, ink: p.sandInk },
  },
  elevation: {
    level1: '0 1px 2px rgba(24, 59, 86, 0.04), 0 4px 16px -4px rgba(24, 59, 86, 0.08)',
    level2: '0 2px 4px rgba(24, 59, 86, 0.05), 0 12px 28px -6px rgba(24, 59, 86, 0.12)',
    level3: '0 4px 8px rgba(24, 59, 86, 0.06), 0 24px 48px -10px rgba(24, 59, 86, 0.18)',
  },
};

const dark: Theme = {
  colors: {
    background: p.nightBg,
    surface: p.nightSurface,
    surfaceMuted: p.nightSurfaceSecondary,
    border: p.nightBorder,
    controlBorder: p.nightControl,
    text: p.nightText,
    textMuted: p.nightTextSecondary,
    textPlaceholder: p.nightTextSecondary,
    accentText: p.navyLight,
    secondaryText: p.tealPale,
    primary: p.navyButton,
    onPrimary: p.white,
    secondary: p.tealNight,
    onSecondary: p.white,
    danger: p.dangerNight,
    dangerText: p.dangerTextNight,
    onDanger: p.white,
    focusRing: p.navyLight,
    mapOcean: p.nightSea,
    mapLand: p.nightLand,
    mapLandBorder: p.nightBg,
    mapGraticule: p.nightSeaLine,
    mapUnavailable: p.nightUnavailable,
    rareEdge: p.goldLight,
    scrim: p.scrim,
  },
  status: {
    visited: {
      mapFill: p.tealBright,
      mapStroke: p.tealPale,
      chipBackground: mix(p.tealBright, p.nightSurface, 0.2),
      chipText: p.tealPale,
    },
    lived: {
      mapFill: p.livedBlueNight,
      mapStroke: p.livedLineNight,
      chipBackground: mix(p.livedBlueNight, p.nightSurface, 0.25),
      chipText: p.livedLineNight,
    },
    wishlist: {
      mapFill: p.coralNightFill,
      mapStroke: p.coralLight,
      chipBackground: mix(p.coralSoft, p.nightSurface, 0.16),
      chipText: p.nightText,
    },
  },
  compare: {
    both: { mapFill: p.tealBright, mapStroke: p.tealPale },
    me: { mapFill: p.livedBlueNight, mapStroke: p.livedLineNight },
    them: { mapFill: mix(p.nightControl, p.white, 0.2), mapStroke: p.nightTextSecondary },
    together: { mapFill: p.coralNightFill, mapStroke: p.coralLight },
  },
  stamp: {
    blush: { paper: mix(p.coralSoft, p.nightSurface, 0.14), ink: p.coralSoft },
    sage: { paper: mix(p.tealBright, p.nightSurface, 0.16), ink: p.tealPale },
    sky: { paper: mix(p.navyLight, p.nightSurface, 0.12), ink: p.navyLight },
    lilac: { paper: mix(p.slateLight, p.nightSurface, 0.12), ink: p.slateLight },
    honey: { paper: mix(p.sandSoft, p.nightSurface, 0.12), ink: p.sandSoft },
  },
  elevation: {
    level1: '0 1px 2px rgba(0, 0, 0, 0.3), 0 4px 16px -4px rgba(0, 0, 0, 0.35)',
    level2: '0 2px 4px rgba(0, 0, 0, 0.35), 0 12px 28px -6px rgba(0, 0, 0, 0.45)',
    level3: '0 4px 8px rgba(0, 0, 0, 0.4), 0 24px 48px -10px rgba(0, 0, 0, 0.55)',
  },
};

export const themes: Record<ThemeName, Theme> = { light, dark };
