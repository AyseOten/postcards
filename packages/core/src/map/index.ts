import { MAP_DOTS, MAP_FRAME, MAP_SHAPES, MAP_VIEWBOX } from './map.generated';
import type { MapDot, MapFrame, MapShape, MapViewBox } from './types';

export type { MapDot, MapFrame, MapShape, MapShapeKind, MapViewBox } from './types';
export { DISPUTED, SHAPES_WITHOUT_ID, TERRITORIES } from './map-config';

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
