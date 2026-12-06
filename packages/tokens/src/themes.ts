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
  focusRing: Hex;
  mapOcean: Hex;
  mapLand: Hex;
  mapLandBorder: Hex;
  /** 10° grid lines on the ocean. Decorative. */
  mapGraticule: Hex;
  /** Territories and disputed areas: drawn, but not markable (ADR 0005). */
  mapUnavailable: Hex;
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

const light: Theme = {
  colors: {
    background: p.creamPaper,
    surface: p.white,
    surfaceMuted: p.creamMuted,
    border: p.stoneBorder,
    controlBorder: p.stoneControl,
    text: p.warmCharcoal,
    textMuted: p.inkTaupe,
    textPlaceholder: p.inkPlaceholder,
    accentText: p.terracottaDeep,
    secondaryText: p.aegeanDeep,
    primary: p.terracottaDeep,
    onPrimary: p.white,
    secondary: p.aegeanDeep,
    onSecondary: p.white,
    focusRing: p.terracottaDeep,
    mapOcean: p.seaMist,
    mapLand: p.parchmentLand,
    mapLandBorder: p.stoneLine,
    mapGraticule: p.seaLine,
    mapUnavailable: p.stoneUnavailable,
  },
  status: {
    visited: {
      mapFill: p.terracotta,
      mapStroke: p.terracottaDeep,
      chipBackground: mix(p.terracotta, p.white, 0.14),
      chipText: p.terracottaDeep,
    },
    lived: {
      mapFill: p.seaTeal,
      mapStroke: p.tealInk,
      chipBackground: mix(p.seaTeal, p.white, 0.14),
      chipText: p.tealInk,
    },
    wishlist: {
      mapFill: p.sand,
      mapStroke: p.sandInk,
      chipBackground: mix(p.sand, p.white, 0.3),
      chipText: p.sandInk,
    },
  },
  compare: {
    both: { mapFill: p.seaTeal, mapStroke: p.tealInk },
    me: { mapFill: p.terracotta, mapStroke: p.terracottaDeep },
    them: { mapFill: p.violet, mapStroke: p.violetInk },
    together: { mapFill: p.sand, mapStroke: p.sandInk },
  },
  stamp: {
    blush: { paper: mix(p.terracotta, p.white, 0.1), ink: p.terracottaDeep },
    sage: { paper: mix(p.seaTeal, p.white, 0.1), ink: p.tealInk },
    sky: { paper: mix(p.mediterraneanSky, p.white, 0.1), ink: p.aegeanDeep },
    lilac: { paper: mix(p.violet, p.white, 0.1), ink: p.violetInk },
    honey: { paper: mix(p.sand, p.white, 0.3), ink: p.sandInk },
  },
  elevation: {
    level1: '0 4px 20px -2px rgba(90, 70, 50, 0.05), 0 1px 3px rgba(90, 70, 50, 0.03)',
    level2: '0 12px 28px -4px rgba(90, 70, 50, 0.09), 0 4px 8px -2px rgba(90, 70, 50, 0.04)',
    level3: '0 24px 48px -8px rgba(90, 70, 50, 0.14), 0 8px 16px -4px rgba(90, 70, 50, 0.06)',
  },
};

const dark: Theme = {
  colors: {
    background: p.midnightKraft,
    surface: p.sepiaCard,
    surfaceMuted: p.sepiaMuted,
    border: p.weatheredBorder,
    controlBorder: p.weatheredControl,
    text: p.creamIvory,
    textMuted: p.softHaze,
    textPlaceholder: p.hazePlaceholder,
    accentText: p.terracottaLight,
    secondaryText: p.aegeanLight,
    primary: p.terracottaDeep,
    onPrimary: p.white,
    secondary: p.aegeanDeep,
    onSecondary: p.white,
    focusRing: p.terracottaLight,
    mapOcean: p.deepSea,
    mapLand: p.weatheredLand,
    mapLandBorder: p.midnightKraft,
    mapGraticule: p.deepSeaLine,
    mapUnavailable: p.weatheredUnavailable,
  },
  status: {
    visited: {
      mapFill: p.terracotta,
      mapStroke: p.terracottaLight,
      chipBackground: mix(p.terracotta, p.sepiaCard, 0.22),
      chipText: p.terracottaLight,
    },
    lived: {
      mapFill: p.seaTeal,
      mapStroke: p.tealLight,
      chipBackground: mix(p.seaTeal, p.sepiaCard, 0.25),
      chipText: p.tealLight,
    },
    wishlist: {
      mapFill: p.sandDark,
      mapStroke: p.sandLight,
      chipBackground: mix(p.sandDark, p.sepiaCard, 0.4),
      chipText: p.sandLight,
    },
  },
  compare: {
    both: { mapFill: p.seaTeal, mapStroke: p.tealLight },
    me: { mapFill: p.terracotta, mapStroke: p.terracottaLight },
    them: { mapFill: p.violetDark, mapStroke: p.violetLight },
    together: { mapFill: p.sandDark, mapStroke: p.sandLight },
  },
  stamp: {
    blush: { paper: mix(p.terracotta, p.sepiaCard, 0.14), ink: p.terracottaLight },
    sage: { paper: mix(p.seaTeal, p.sepiaCard, 0.16), ink: p.tealLight },
    sky: { paper: mix(p.mediterraneanSky, p.sepiaCard, 0.18), ink: p.aegeanLight },
    lilac: { paper: mix(p.violetDark, p.sepiaCard, 0.16), ink: p.violetLight },
    honey: { paper: mix(p.sandDark, p.sepiaCard, 0.3), ink: p.sandLight },
  },
  elevation: {
    level1: '0 4px 24px -2px rgba(0, 0, 0, 0.4), 0 1px 2px rgba(255, 255, 255, 0.02)',
    level2: '0 12px 32px -4px rgba(0, 0, 0, 0.5), 0 4px 8px -2px rgba(0, 0, 0, 0.3)',
    level3: '0 24px 56px -8px rgba(0, 0, 0, 0.6), 0 8px 16px -4px rgba(0, 0, 0, 0.35)',
  },
};

export const themes: Record<ThemeName, Theme> = { light, dark };
