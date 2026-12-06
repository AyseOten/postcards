import type { CountryCode } from '../types';
import type { MapShapeKind } from '../map/types';

/** A place on the globe as longitude/latitude polygons ([lon, lat] rings, GeoJSON order). */
export interface GlobeShape {
  code: CountryCode;
  kind: MapShapeKind;
  /** Same as MapShape.small. */
  small?: true;
  polygons: readonly (readonly (readonly [number, number])[])[][];
}

/** A small country drawn as a dot, at its longitude/latitude. */
export interface GlobeDot {
  code: CountryCode;
  lon: number;
  lat: number;
}

/**
 * Where a place's name goes on the globe (SPEC.md §5.1): the centre of its largest part and
 * that part's east–west width in degrees of arc (0.2 for dots).
 */
export interface GlobeLabel {
  code: CountryCode;
  lon: number;
  lat: number;
  width: number;
}
