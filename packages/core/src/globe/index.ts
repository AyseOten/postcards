/**
 * The world as a globe (ADR 0017): the same places as the flat map, projected on demand with an
 * orthographic projection. A separate entry point (`@postcards/core/globe`) so the ~140 KB of
 * longitude/latitude data loads only when the globe is opened.
 */
import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import type { CountryCode } from '../types';
import type { MapShapeKind } from '../map/types';
import { GLOBE_DOTS, GLOBE_LABELS, GLOBE_SHAPES } from './globe.generated';

export type { GlobeDot, GlobeLabel, GlobeShape } from './types';

export interface GlobeView {
  /** Longitude and latitude at the centre of the globe. */
  centre: { lon: number; lat: number };
  /** 1 = the globe fits the box; up to GLOBE_MAX_ZOOM. */
  zoom: number;
  /** Size of the box in pixels. */
  width: number;
  height: number;
}

export interface GlobeFrame {
  sphere: string;
  graticule: string;
  /** Places on the visible side; hidden ones are left out. */
  shapes: { code: CountryCode; kind: MapShapeKind; small?: true; d: string }[];
  dots: { code: CountryCode; x: number; y: number }[];
  /**
   * Name anchors on the visible side, away from the edge, with the place's width on screen in
   * pixels (shrinking towards the edge). The UI shows a name when it fits (SPEC.md §5.1).
   */
  labels: { code: CountryCode; x: number; y: number; width: number }[];
}

/** Names closer than this to the globe's edge (degrees from the centre) are left out. */
const LABEL_MAX_ANGLE = 75;

export const GLOBE_MIN_ZOOM = 1;
export const GLOBE_MAX_ZOOM = 16;
/** Türkiye: where the globe starts (SPEC.md §3). */
export const GLOBE_HOME = { lon: 35, lat: 39 } as const;

const GRATICULE = geoGraticule10();
const SPHERE = { type: 'Sphere' } as const;

function projectionFor(view: GlobeView) {
  const radius = (Math.min(view.width, view.height) / 2) * 0.92 * view.zoom;
  return geoOrthographic()
    .rotate([-view.centre.lon, -view.centre.lat])
    .scale(radius)
    .translate([view.width / 2, view.height / 2])
    .clipAngle(90)
    .precision(0.5);
}

/** SVG paths for the globe seen from `view`. Pure; runs on web, mobile and server. */
export function projectGlobe(view: GlobeView): GlobeFrame {
  const projection = projectionFor(view);
  const path = geoPath(projection).digits(1);
  const centre: [number, number] = [view.centre.lon, view.centre.lat];
  const shapes: GlobeFrame['shapes'] = [];
  for (const shape of GLOBE_SHAPES) {
    const d = path({
      type: 'MultiPolygon',
      coordinates: shape.polygons as unknown as number[][][][],
    });
    if (d)
      shapes.push({
        code: shape.code,
        kind: shape.kind,
        ...(shape.small ? { small: true } : {}),
        d,
      });
  }
  const dots: GlobeFrame['dots'] = [];
  for (const dot of GLOBE_DOTS) {
    // Only dots on the near side (less than 90° from the centre).
    if (geoDistance([dot.lon, dot.lat], centre) >= Math.PI / 2) continue;
    const point = projection([dot.lon, dot.lat]);
    if (point) dots.push({ code: dot.code, x: point[0], y: point[1] });
  }
  const radius = projection.scale();
  const labels: GlobeFrame['labels'] = [];
  for (const label of GLOBE_LABELS) {
    const angle = geoDistance([label.lon, label.lat], centre);
    if (angle >= (LABEL_MAX_ANGLE * Math.PI) / 180) continue;
    const point = projection([label.lon, label.lat]);
    if (!point) continue;
    // Arc width in radians × radius, foreshortened by the angle from the centre.
    const width = ((label.width * Math.PI) / 180) * radius * Math.cos(angle);
    labels.push({ code: label.code, x: point[0], y: point[1], width: Math.round(width) });
  }
  return { sphere: path(SPHERE) ?? '', graticule: path(GRATICULE) ?? '', shapes, dots, labels };
}

/**
 * Turns the globe by a drag of (dx, dy) pixels: the point under the pointer follows it.
 * Latitude stays within ±80° so the globe never flips over a pole.
 */
export function rotateBy(view: GlobeView, dx: number, dy: number): GlobeView {
  const radius = (Math.min(view.width, view.height) / 2) * 0.92 * view.zoom;
  const degreesPerPixel = 180 / (Math.PI * radius);
  const lon = wrap(view.centre.lon - dx * degreesPerPixel);
  const lat = Math.max(-80, Math.min(80, view.centre.lat + dy * degreesPerPixel));
  return { ...view, centre: { lon, lat } };
}

/** Zooms by a factor, within GLOBE_MIN_ZOOM–GLOBE_MAX_ZOOM. */
export function zoomGlobe(view: GlobeView, factor: number): GlobeView {
  const zoom = Math.max(GLOBE_MIN_ZOOM, Math.min(GLOBE_MAX_ZOOM, view.zoom * factor));
  return { ...view, zoom };
}

/** Longitude in −180…180. */
function wrap(lon: number): number {
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}
