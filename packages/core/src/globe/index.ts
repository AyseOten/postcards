/**
 * The world as a globe (ADR 0017): the same places as the flat map, projected on demand with an
 * orthographic projection. A separate entry point (`@postcards/core/globe`) so the ~140 KB of
 * longitude/latitude data loads only when the globe is opened.
 */
import { geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from 'd3-geo';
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

function projectionFor(view: GlobeView, quick = false) {
  const radius = (Math.min(view.width, view.height) / 2) * 0.92 * view.zoom;
  return (
    geoOrthographic()
      .rotate([-view.centre.lon, -view.centre.lat])
      .scale(radius)
      .translate([view.width / 2, view.height / 2])
      .clipAngle(90)
      // Quick frames (a finger turning the globe on a phone) skip the adaptive resampling, the
      // slowest step; the full frame follows when the finger stops (2026-12-11).
      .precision(quick ? 0 : 0.5)
  );
}

type Shape = (typeof GLOBE_SHAPES)[number];
let coarse: readonly Shape[] | undefined;
/**
 * The shapes with about one point in four kept (rings stay closed, small rings keep at least
 * four points): enough while the globe is turning, a quarter of the work.
 */
function coarseShapes(): readonly Shape[] {
  if (coarse) return coarse;
  const thin = (ring: readonly (readonly number[])[]) => {
    if (ring.length <= 16) return ring;
    const kept = ring.filter((_, i) => i % 4 === 0);
    kept.push(ring[ring.length - 1] as readonly number[]);
    return kept;
  };
  coarse = GLOBE_SHAPES.map(
    (shape) =>
      ({
        ...shape,
        polygons: (shape.polygons as unknown as (readonly (readonly number[])[])[][]).map(
          (polygon) => polygon.map(thin),
        ),
      }) as unknown as Shape,
  );
  return coarse;
}

/** SVG paths for the globe seen from `view`. Pure; runs on web, mobile and server. */
export function projectGlobe(view: GlobeView, options: { quick?: boolean } = {}): GlobeFrame {
  const projection = projectionFor(view, options.quick);
  const path = geoPath(projection).digits(options.quick ? 0 : 1);
  const centre: [number, number] = [view.centre.lon, view.centre.lat];
  const shapes: GlobeFrame['shapes'] = [];
  for (const shape of options.quick ? coarseShapes() : GLOBE_SHAPES) {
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

/** Where a place's name sits on the globe: a good centre to turn the globe to (Replay, 2026-12-10). */
export function placeCentre(code: CountryCode): { lon: number; lat: number } | undefined {
  const label = GLOBE_LABELS.find((l) => l.code === code);
  return label ? { lon: label.lon, lat: label.lat } : undefined;
}

/** A point on the globe's visible side in pixels, or undefined behind it. */
export function globePoint(
  view: GlobeView,
  lon: number,
  lat: number,
): { x: number; y: number } | undefined {
  if (geoDistance([lon, lat], [view.centre.lon, view.centre.lat]) > Math.PI / 2) return undefined;
  const xy = projectionFor(view)([lon, lat]);
  return xy ? { x: xy[0], y: xy[1] } : undefined;
}

/**
 * The great-circle route from a to b as an SVG path, drawn up to `fraction` (0–1) of its length,
 * clipped to the visible side: a flight being drawn in the Replay.
 */
export function globeArc(
  view: GlobeView,
  a: { lon: number; lat: number },
  b: { lon: number; lat: number },
  fraction = 1,
): string {
  const along = geoInterpolate([a.lon, a.lat], [b.lon, b.lat]);
  const steps = 48;
  const end = Math.max(0, Math.min(1, fraction));
  const points: [number, number][] = [];
  for (let i = 0; i <= steps; i++) points.push(along((i / steps) * end));
  return geoPath(projectionFor(view)).digits(1)({ type: 'LineString', coordinates: points }) ?? '';
}
