import { geoNaturalEarth1 } from 'd3-geo';
import { getMapDots, getMapLabels, getMapViewBox } from '../map';
import { MAP_WIDTH } from '../map/map-config';
import type { Trip } from '../trips';
import type { CountryCode } from '../types';
import { getAirport } from './index';

/**
 * The small route map on a trip's page (Phase 3 spec §5.5, deferred from the flights step): the
 * stops in order and the flights as arcs, in the world map's own coordinates, framed around the
 * route. Pure, so the web and the mobile app draw the same thing.
 */
export interface RouteMap {
  /** "x y width height" around the route, within the world map. */
  viewBox: string;
  /** One map unit for marks: dots and lines are sized from it so they look the same at any zoom. */
  unit: number;
  /** The trip's stops where they are on the map, numbered from 1. */
  stops: { code: CountryCode; x: number; y: number; n: number }[];
  /** Ground legs between stops (not flown), as straight segments. */
  legs: { x1: number; y1: number; x2: number; y2: number }[];
  /** Flights as quadratic arcs ("M … Q …"), with their airports. */
  flights: { id: string; d: string; from: string; to: string }[];
  airports: { code: string; x: number; y: number }[];
}

// The same projection the world map was generated with (scripts/generate-map.mjs).
const projection = geoNaturalEarth1().fitWidth(MAP_WIDTH, { type: 'Sphere' });

let places: Map<CountryCode, { x: number; y: number }> | undefined;
/** A country's place on the map: the centre of its largest part, or its dot. */
function placeOf(code: CountryCode) {
  if (!places) {
    places = new Map();
    for (const dot of getMapDots()) places.set(dot.code, { x: dot.x, y: dot.y });
    for (const label of getMapLabels()) places.set(label.code, { x: label.x, y: label.y });
  }
  return places.get(code);
}

function project(lon: number, lat: number) {
  const point = projection([lon, lat]);
  return point ? { x: point[0], y: point[1] } : undefined;
}

/** An arc bowing upward (north on the map) by a fifth of its length. */
function arc(a: { x: number; y: number }, b: { x: number; y: number }) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  // The normal pointing up the map (negative y).
  let nx = -dy / length;
  let ny = dx / length;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const bow = length * 0.2;
  const c = { x: mx + nx * bow, y: my + ny * bow };
  const r = (n: number) => Math.round(n * 10) / 10;
  return {
    d: `M${r(a.x)} ${r(a.y)}Q${r(c.x)} ${r(c.y)} ${r(b.x)} ${r(b.y)}`,
    control: c,
  };
}

/**
 * The route map for a trip, or undefined when it has nothing to place on the map. `ratio` is the
 * box's width / height: a tall phone screen gets a tall frame, so the whole route shows instead
 * of a crop of its middle (2026-12-11: IST → NRT showed only Central Asia).
 */
export function tripRouteMap(trip: Trip, ratio = 16 / 9): RouteMap | undefined {
  const stops = trip.stops.flatMap((stop, i) => {
    const p = placeOf(stop.countryCode);
    return p ? [{ code: stop.countryCode, x: p.x, y: p.y, n: i + 1 }] : [];
  });

  const airports = new Map<string, { code: string; x: number; y: number }>();
  const flights: RouteMap['flights'] = [];
  const controls: { x: number; y: number }[] = [];
  for (const flight of trip.flights) {
    const from = getAirport(flight.from);
    const to = getAirport(flight.to);
    const a = from && project(from.lon, from.lat);
    const b = to && project(to.lon, to.lat);
    if (!from || !to || !a || !b) continue;
    airports.set(from.code, { code: from.code, ...a });
    airports.set(to.code, { code: to.code, ...b });
    const { d, control } = arc(a, b);
    controls.push(control);
    flights.push({ id: flight.id, d, from: from.code, to: to.code });
  }

  // A ground leg is drawn unless the traveller flew to the next stop and the flights are there.
  const legs: RouteMap['legs'] = [];
  for (let i = 1; i < trip.stops.length; i += 1) {
    const flown = trip.stops[i]?.transport === 'flight' && flights.length > 0;
    const a = stops.find((s) => s.n === i);
    const b = stops.find((s) => s.n === i + 1);
    if (!flown && a && b) legs.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
  }

  const points = [...stops, ...airports.values(), ...controls];
  if (points.length === 0) return undefined;

  // Frame: the route's box with room around it, at least a region's size, in the box's shape.
  const { height: mapHeight } = getMapViewBox();
  let minX = Math.min(...points.map((p) => p.x));
  let maxX = Math.max(...points.map((p) => p.x));
  let minY = Math.min(...points.map((p) => p.y));
  let maxY = Math.max(...points.map((p) => p.y));
  const pad = Math.max(25, 0.2 * Math.max(maxX - minX, maxY - minY));
  minX -= pad;
  maxX += pad;
  minY -= pad;
  maxY += pad;
  let width = Math.max(maxX - minX, 120);
  let height = Math.max(maxY - minY, 60);
  if (width / height < ratio) width = height * ratio;
  else height = width / ratio;
  width = Math.min(width, MAP_WIDTH);
  // A wide frame stays within the map; a tall one may reach past it (ocean above and below)
  // rather than cut the route's ends.
  if (ratio >= 1) height = Math.min(height, mapHeight);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const x = Math.min(Math.max(cx - width / 2, 0), MAP_WIDTH - width);
  const y =
    height > mapHeight
      ? (mapHeight - height) / 2
      : Math.min(Math.max(cy - height / 2, 0), mapHeight - height);
  const r = (n: number) => Math.round(n * 10) / 10;

  return {
    viewBox: `${r(x)} ${r(y)} ${r(width)} ${r(height)}`,
    unit: r(width / 100),
    stops,
    legs,
    flights,
    airports: [...airports.values()],
  };
}
