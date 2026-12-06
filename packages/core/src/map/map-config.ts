import type { CountryCode } from '../types';

/**
 * Hand-made map decisions (ADR 0005, ADR 0006), read by scripts/generate-map.mjs.
 * The generator fails if a world-atlas shape is not covered by the country data or these lists,
 * so every shape on the map is classified on purpose.
 */

/** Width of the generated SVG coordinate system; the height follows from the projection. */
export const MAP_WIDTH = 1000;

/** Decimal places kept in path coordinates (smaller file, invisible at screen size). */
export const MAP_PRECISION = 1;

/** Decimals kept for longitude/latitude in the globe data (0.1° ≈ 11 km; ADR 0017). */
export const GLOBE_PRECISION = 1;

/**
 * Shapes whose bounding box is smaller than this (map units², map 1000 wide) are "small":
 * small islands and countries get a thinner outline when marked, so the outline does not
 * hide the fill (Luxembourg 3, Cyprus 9, Jamaica 15, Belgium 53).
 */
export const SMALL_SHAPE_AREA = 50;

/**
 * world-atlas (countries-110m) shapes that have no numeric id. This is a fixed mapping for
 * one dataset, keyed by the dataset's own feature name, not name matching of user input.
 */
export const SHAPES_WITHOUT_ID: Readonly<Record<string, CountryCode>> = {
  Kosovo: 'XK',
  'N. Cyprus': 'XN',
  Somaliland: 'SO', // drawn as part of Somalia (ADR 0005)
};

/** Territories with their own shape: grey, not markable in v0.1, shown with their country. */
export const TERRITORIES: Readonly<Record<CountryCode, CountryCode>> = {
  FK: 'GB', // Falkland Islands
  GL: 'DK', // Greenland
  NC: 'FR', // New Caledonia
  PR: 'US', // Puerto Rico
  TF: 'FR', // French Southern and Antarctic Lands
};

/** Disputed areas: grey, not markable, no owner shown. */
export const DISPUTED: readonly CountryCode[] = ['EH']; // Western Sahara

/**
 * Dot positions ([longitude, latitude]) for markable countries that have no shape in either
 * world-atlas scale. Others without a 110m shape get the centroid of their 50m shape.
 */
export const DOT_COORDINATES: Readonly<Record<CountryCode, readonly [number, number]>> = {
  TV: [179.2, -8.52], // Tuvalu, Funafuti
};
