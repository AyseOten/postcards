/**
 * How the Replay moves (spec §5.2): where each scene is at a moment, the counters, which trip
 * is being drawn, where the globe looks and which countries are filled. Pure and tested; the web
 * app only draws what these say.
 */
import { getAirport } from '../airports';
import { GLOBE_HOME, placeCentre } from '../globe';
import type { CountryCode } from '../types';
import { replaySceneAt, type ReplayScript, type ReplaySceneKind } from './index';

/** The scene at a moment and how far into it, 0–1. */
export function sceneTime(ms: number): { kind: ReplaySceneKind; t: number } {
  const scene = replaySceneAt(ms);
  const t = (ms - scene.startMs) / (scene.endMs - scene.startMs);
  return { kind: scene.kind, t: Math.min(1, Math.max(0, t)) };
}

/** Smooth in and out. */
export function ease(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}

/** A number counting up: 0 at the start, the value from 80% of the way. */
export function countUp(value: number, t: number): number {
  return Math.round(value * ease(Math.min(1, t / 0.8)));
}

/** In the routes scene: the trip being drawn and how far its route is (each trip gets a slice). */
export function routeAt(script: ReplayScript, t: number): { index: number; progress: number } {
  const count = Math.max(1, script.trips.length);
  const position = Math.min(count - 1e-9, Math.max(0, t) * count);
  const index = Math.floor(position);
  return { index, progress: ease(Math.min(1, (position - index) / 0.75)) };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** The shorter way round between two longitudes. */
const lerpLon = (a: number, b: number, t: number) => {
  let d = b - a;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return a + d * t;
};

/** Where the globe looks during the globe scene: from home (Türkiye) to the first trip's country. */
export function globeCentreAt(script: ReplayScript, t: number): { lon: number; lat: number } {
  const first = script.countries[0];
  const target = (first && placeCentre(first)) || GLOBE_HOME;
  const k = ease(Math.min(1, t / 0.6));
  return { lon: lerpLon(GLOBE_HOME.lon, target.lon, k), lat: lerp(GLOBE_HOME.lat, target.lat, k) };
}

/** The countries filled in so far in the globe scene, in the order they were reached. */
export function filledCountries(script: ReplayScript, t: number): CountryCode[] {
  const shown = Math.ceil(script.countries.length * Math.min(1, Math.max(0, (t - 0.25) / 0.65)));
  return script.countries.slice(0, shown);
}

/** A trip's legs as positions: its flights' airports, else its countries' centres. */
export function tripLegs(
  airports: readonly string[],
  countries: readonly CountryCode[],
): { lon: number; lat: number }[] {
  const fromAirports = airports
    .map((code) => getAirport(code))
    .filter((a) => a !== undefined)
    .map((a) => ({ lon: a.lon, lat: a.lat }));
  if (fromAirports.length >= 2) return fromAirports;
  return countries.map((c) => placeCentre(c)).filter((p) => p !== undefined);
}
