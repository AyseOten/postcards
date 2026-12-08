import { foldForSearch } from '../search';
import { AIRPORTS, AIRPORTS_SOURCE_DATE } from './airports.generated';
import type { AirportRow } from './types';

export { AIRPORTS_SOURCE_DATE };
export type { AirportRow };

/**
 * Airports for flights (Phase 3 spec §5.3, ADR 0015), from OurAirports. Imported through
 * `@postcards/core/airports` only on the trips screens, so other pages never load the data.
 */
export interface Airport {
  code: string;
  name: string;
  city: string;
  countryCode: string;
  lat: number;
  lon: number;
}

const toAirport = ([code, name, city, countryCode, lat, lon]: AirportRow): Airport => ({
  code,
  name,
  city,
  countryCode,
  lat,
  lon,
});

let byCode: Map<string, Airport> | undefined;
let folded: { airport: Airport; code: string; text: string }[] | undefined;

function index() {
  if (!byCode) {
    byCode = new Map(AIRPORTS.map((row) => [row[0], toAirport(row)]));
    folded = [...byCode.values()].map((airport) => ({
      airport,
      code: airport.code.toLowerCase(),
      text: foldForSearch(`${airport.city} ${airport.name}`),
    }));
  }
  return { byCode, folded: folded ?? [] };
}

/** The airport with this IATA code, or undefined (a code that left the data stays readable). */
export function getAirport(code: string): Airport | undefined {
  return index().byCode.get(code.toUpperCase());
}

/**
 * Airports matching a query by code, city or name, without regard to case or accents
 * ("ist", "istanbul", "Haneda"): an exact code first, then names and cities that start with the
 * query, then the rest that contain it.
 */
export function searchAirports(query: string, limit = 8): Airport[] {
  const q = foldForSearch(query);
  if (!q) return [];
  const scored: { airport: Airport; score: number }[] = [];
  for (const { airport, code, text } of index().folded) {
    const words = text.split(' ');
    const score =
      code === q
        ? 0
        : text.startsWith(q)
          ? 1
          : words.some((w) => w.startsWith(q))
            ? 2
            : text.includes(q)
              ? 3
              : -1;
    if (score >= 0) scored.push({ airport, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.airport.code.localeCompare(b.airport.code))
    .slice(0, limit)
    .map((s) => s.airport);
}

const EARTH_RADIUS_KM = 6371;

/** Great-circle distance in km between two points (haversine). */
export function distanceKm(
  a: Pick<Airport, 'lat' | 'lon'>,
  b: Pick<Airport, 'lat' | 'lon'>,
): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** A flight's distance in whole km, or undefined when an airport is unknown. */
export function flightKm(from: string, to: string): number | undefined {
  const a = getAirport(from);
  const b = getAirport(to);
  return a && b ? Math.round(distanceKm(a, b)) : undefined;
}

export { tripRouteMap, type RouteMap } from './route-map';
