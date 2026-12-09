import { MAP_DOTS, MAP_FRAME, MAP_LABELS, MAP_SHAPES, MAP_VIEWBOX } from './map.generated';
import type { MapDot, MapFrame, MapLabel, MapShape, MapViewBox } from './types';

export type { MapDot, MapFrame, MapLabel, MapShape, MapShapeKind, MapViewBox } from './types';
export { DISPUTED, SHAPES_WITHOUT_ID, TERRITORIES } from './map-config';
export { getStampShape, type StampShape } from './stamp';
export { arcPath, type MapPoint } from './arc';
export { continentBox, type MapBox } from './focus';

/** Size of the coordinate system used by all shapes and dots (use as the SVG viewBox). */
export function getMapViewBox(): MapViewBox {
  return MAP_VIEWBOX;
}

/** Every shape on the map: markable countries (and AQ), grey territories and disputed areas. */
export function getMapShapes(): readonly MapShape[] {
  return MAP_SHAPES;
}

/** Markable countries too small for a shape at this scale, drawn as dots. */
export function getMapDots(): readonly MapDot[] {
  return MAP_DOTS;
}

/** The globe's outline and 10° grid, in the same coordinates as the shapes. */
export function getMapFrame(): MapFrame {
  return MAP_FRAME;
}

/** One name label per markable place, for when the map is zoomed in (SPEC.md §5.1). */
export function getMapLabels(): readonly MapLabel[] {
  return MAP_LABELS;
}
