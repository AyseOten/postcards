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

/*
 * "Airmail" palette (2026-12-07 trial, ADR 0024): postcard cream paper, stamp-ink blue for
 * buttons and text accents, post-box red for "Gittim", airmail blue for "Yaşadım", mustard for
 * "İstiyorum". The earlier warm terracotta palette is in git history (ADR 0003, 0004, 0018).
 */
const light: Theme = {
  colors: {
    background: p.postcardCream,
    surface: p.white,
    surfaceMuted: p.creamCard,
    border: p.paperBorder,
    controlBorder: p.slateControl,
    text: p.inkNavy,
    textMuted: p.inkSlate,
    textPlaceholder: p.inkSlatePlaceholder,
    accentText: p.postRedDeep,
    secondaryText: p.inkBlue,
    primary: p.inkBlue,
    onPrimary: p.white,
    secondary: p.postRedDeep,
    onSecondary: p.white,
    focusRing: p.inkBlue,
    mapOcean: p.airmailSea,
    mapLand: p.paperLand,
    mapLandBorder: p.paperLine,
    mapGraticule: p.airmailSeaLine,
    mapUnavailable: p.stoneUnavailable,
  },
  status: {
    visited: {
      mapFill: p.postRed,
      mapStroke: p.postRedDeep,
      chipBackground: mix(p.postRed, p.white, 0.12),
      chipText: p.postRedDeep,
    },
    lived: {
      mapFill: p.airmailBlue,
      mapStroke: p.airmailInk,
      chipBackground: mix(p.airmailBlue, p.white, 0.12),
      chipText: p.airmailInk,
    },
    wishlist: {
      mapFill: p.mustard,
      mapStroke: p.mustardInk,
      chipBackground: mix(p.mustard, p.white, 0.25),
      chipText: p.mustardInk,
    },
  },
  compare: {
    both: { mapFill: p.airmailBlue, mapStroke: p.airmailInk },
    me: { mapFill: p.postRed, mapStroke: p.postRedDeep },
    them: { mapFill: p.seaTeal, mapStroke: p.tealInk },
    together: { mapFill: p.mustard, mapStroke: p.mustardInk },
  },
  stamp: {
    blush: { paper: mix(p.postRed, p.white, 0.1), ink: p.postRedDeep },
    sage: { paper: mix(p.seaTeal, p.white, 0.1), ink: p.tealInk },
    sky: { paper: mix(p.airmailBlue, p.white, 0.1), ink: p.airmailInk },
    lilac: { paper: mix(p.violet, p.white, 0.1), ink: p.violetInk },
    honey: { paper: mix(p.mustard, p.white, 0.25), ink: p.mustardInk },
  },
  elevation: {
    level1: '0 4px 20px -2px rgba(28, 34, 48, 0.05), 0 1px 3px rgba(28, 34, 48, 0.03)',
    level2: '0 12px 28px -4px rgba(28, 34, 48, 0.09), 0 4px 8px -2px rgba(28, 34, 48, 0.04)',
    level3: '0 24px 48px -8px rgba(28, 34, 48, 0.14), 0 8px 16px -4px rgba(28, 34, 48, 0.06)',
  },
};

const dark: Theme = {
  colors: {
    background: p.nightNavy,
    surface: p.nightCard,
    surfaceMuted: p.nightMuted,
    border: p.nightBorder,
    controlBorder: p.nightControl,
    text: p.paperWhite,
    textMuted: p.nightHaze,
    textPlaceholder: p.nightPlaceholder,
    accentText: p.postRedLight,
    secondaryText: p.inkBlueLight,
    primary: p.airmailMid,
    onPrimary: p.white,
    secondary: p.postRedDeep,
    onSecondary: p.white,
    focusRing: p.inkBlueLight,
    mapOcean: p.nightSea,
    mapLand: p.nightLand,
    mapLandBorder: p.nightNavy,
    mapGraticule: p.nightSeaLine,
    mapUnavailable: p.nightUnavailable,
  },
  status: {
    visited: {
      mapFill: p.postRed,
      mapStroke: p.postRedLight,
      chipBackground: mix(p.postRed, p.nightCard, 0.22),
      chipText: p.postRedLight,
    },
    lived: {
      mapFill: p.airmailBlue,
      mapStroke: p.airmailLight,
      chipBackground: mix(p.airmailBlue, p.nightCard, 0.25),
      chipText: p.airmailLight,
    },
    wishlist: {
      mapFill: p.mustard,
      mapStroke: p.sandLight,
      chipBackground: mix(p.sandDark, p.nightCard, 0.4),
      chipText: p.sandLight,
    },
  },
  compare: {
    both: { mapFill: p.airmailBlue, mapStroke: p.airmailLight },
    me: { mapFill: p.postRed, mapStroke: p.postRedLight },
    them: { mapFill: p.seaTeal, mapStroke: p.tealLight },
    together: { mapFill: p.mustard, mapStroke: p.sandLight },
  },
  stamp: {
    blush: { paper: mix(p.postRed, p.nightCard, 0.14), ink: p.postRedLight },
    sage: { paper: mix(p.seaTeal, p.nightCard, 0.16), ink: p.tealLight },
    sky: { paper: mix(p.airmailBlue, p.nightCard, 0.18), ink: p.airmailLight },
    lilac: { paper: mix(p.violetDark, p.nightCard, 0.16), ink: p.violetLight },
    honey: { paper: mix(p.sandDark, p.nightCard, 0.3), ink: p.sandLight },
  },
  elevation: {
    level1: '0 4px 24px -2px rgba(0, 0, 0, 0.4), 0 1px 2px rgba(255, 255, 255, 0.02)',
    level2: '0 12px 32px -4px rgba(0, 0, 0, 0.5), 0 4px 8px -2px rgba(0, 0, 0, 0.3)',
    level3: '0 24px 56px -8px rgba(0, 0, 0, 0.6), 0 8px 16px -4px rgba(0, 0, 0, 0.35)',
  },
};

export const themes: Record<ThemeName, Theme> = { light, dark };
