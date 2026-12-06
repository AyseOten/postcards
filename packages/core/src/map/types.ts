import type { CountryCode } from '../types';

/**
 * - markable: a country or special region the user can mark (198 countries + AQ)
 * - territory: drawn grey, not markable in v0.1; belongs to a country (ADR 0005)
 * - disputed: drawn grey, not markable, no owner shown (Western Sahara)
 */
export type MapShapeKind = 'markable' | 'territory' | 'disputed';

export interface MapShape {
  /** Markable code, or the territory's own ISO code (GL, PR, …). */
  code: CountryCode;
  kind: MapShapeKind;
  /** For territories: the country they belong to. */
  belongsTo?: CountryCode;
  /** SVG path in MAP_VIEWBOX coordinates (Natural Earth projection). */
  d: string;
  /** Small island or country: drawn with a thinner outline when marked (SMALL_SHAPE_AREA). */
  small?: true;
}

/** A markable country too small to have a shape at this scale, drawn as a dot. */
export interface MapDot {
  code: CountryCode;
  x: number;
  y: number;
}

export interface MapViewBox {
  width: number;
  height: number;
}

/** Drawn behind the countries: the globe's outline (ocean) and a 10° grid of lines. */
export interface MapFrame {
  /** SVG path of the globe's outline in the Natural Earth projection. */
  sphere: string;
  /** SVG path of the parallels and meridians every 10°. */
  graticule: string;
}
