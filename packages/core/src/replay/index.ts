import { flightKm, getAirport } from '../airports';
import { getMarkable, type Continent } from '../countries';
import { tripAirports, tripCountries, tripDays, tripSpan, tripStatus, type Trip } from '../trips';
import type { CountryCode, CountryMark } from '../types';

/** Travel Replay (spec `docs/specs/replay-travel-video.md`, ADR 0033): 15 seconds, one year. */
export const REPLAY_MS = 15_000;
/** Trips that can get a photo, the longest first (spec §5.5a). */
export const REPLAY_PHOTO_SLOTS = 4;
/** Stamps on the ending, new countries first. */
export const REPLAY_STAMPS = 6;

export type ReplaySceneKind = 'opening' | 'globe' | 'routes' | 'numbers' | 'ending';

export interface ReplayScene {
  kind: ReplaySceneKind;
  startMs: number;
  endMs: number;
}

/** The scenes and their timing (spec §5.2). */
export const REPLAY_SCENES: readonly ReplayScene[] = [
  { kind: 'opening', startMs: 0, endMs: 2_000 },
  { kind: 'globe', startMs: 2_000, endMs: 6_000 },
  { kind: 'routes', startMs: 6_000, endMs: 10_000 },
  { kind: 'numbers', startMs: 10_000, endMs: 13_000 },
  { kind: 'ending', startMs: 13_000, endMs: REPLAY_MS },
];

/**
 * One trip as the video shows it: its countries and the airports it flew through, in order.
 * No title, notes, spending, companions or exact dates (spec §5.5); only the month.
 */
export interface ReplayTrip {
  id: string;
  /** "YYYY-MM" of the trip's start. */
  month: string;
  countries: CountryCode[];
  /** IATA codes in flying order (may be empty for trips without flights). */
  airports: string[];
  days: number;
}

/** A line of text, as a template key and its values; the app writes it in the user's language. */
export type ReplayLine =
  | { key: 'opening'; params: { year: number } }
  | { key: 'countries'; params: { count: number; continents: number } }
  | { key: 'firstTime'; params: { country: CountryCode; more: number } }
  /** Airports as IATA codes and their countries, so the app can name them in the user's language. */
  | {
      key: 'longestFlight';
      params: {
        from: string;
        to: string;
        fromCountry: CountryCode;
        toCountry: CountryCode;
        km: number;
      };
    }
  | { key: 'daysAway'; params: { days: number } }
  | { key: 'ending'; params: Record<string, never> };

export interface ReplayScript {
  year: number;
  durationMs: number;
  scenes: readonly ReplayScene[];
  /** The year's trips, in the order they began. */
  trips: ReplayTrip[];
  /** The year's countries in the order they were first reached. */
  countries: CountryCode[];
  /** Countries visited for the first time this year, in order. */
  newCountries: CountryCode[];
  continents: Continent[];
  numbers: {
    trips: number;
    countries: number;
    newCountries: number;
    continents: number;
    km: number;
    days: number;
  };
  /** Trip ids that can get a photo: the longest trips first, at most REPLAY_PHOTO_SLOTS. */
  photoSlots: string[];
  /** Stamps for the ending: new countries first, then the rest, at most REPLAY_STAMPS. */
  stamps: CountryCode[];
  lines: ReplayLine[];
}

const startOf = (trip: Trip) => tripSpan(trip).start ?? '';

/**
 * The Replay of a year, from data already on the device (spec §4), or undefined when the year
 * has no dated past trip. Pure: the same data always gives the same video.
 */
export function replayScript(
  year: number,
  trips: readonly Trip[],
  marks: readonly CountryMark[],
  today: string,
): ReplayScript | undefined {
  const past = trips.filter((t) => tripStatus(t, today) === 'past');
  const inYear = past
    .filter((t) => startOf(t).startsWith(`${year}-`))
    .sort((a, b) => startOf(a).localeCompare(startOf(b)) || a.id.localeCompare(b.id));
  if (inYear.length === 0) return undefined;

  const replayTrips: ReplayTrip[] = inYear.map((t) => ({
    id: t.id,
    month: startOf(t).slice(0, 7),
    countries: tripCountries(t),
    airports: tripAirports(t),
    days: tripDays(t) ?? 0,
  }));

  const countries: CountryCode[] = [];
  for (const t of replayTrips)
    for (const code of t.countries) if (!countries.includes(code)) countries.push(code);

  // New: not in any earlier past trip, and no first-visit year before this one on the map.
  const before = new Set(
    past.filter((t) => startOf(t) < `${year}-`).flatMap((t) => tripCountries(t)),
  );
  const firstYear = new Map(marks.map((m) => [m.countryCode, m.firstVisitYear]));
  const newCountries = countries.filter((code) => {
    const known = firstYear.get(code);
    return !before.has(code) && (known === undefined || known >= year);
  });

  const continents = [
    ...new Set(
      countries.map((code) => getMarkable(code)?.continent).filter((c): c is Continent => !!c),
    ),
  ];

  let km = 0;
  let longest: { from: string; to: string; km: number } | undefined;
  for (const t of inYear)
    for (const f of t.flights) {
      const d = flightKm(f.from, f.to);
      if (d === undefined) continue;
      km += d;
      if (!longest || d > longest.km) longest = { from: f.from, to: f.to, km: d };
    }

  const days = replayTrips.reduce((sum, t) => sum + t.days, 0);
  const photoSlots = [...replayTrips]
    .sort((a, b) => b.days - a.days || a.month.localeCompare(b.month))
    .slice(0, REPLAY_PHOTO_SLOTS)
    .map((t) => t.id);
  const stamps = [...newCountries, ...countries.filter((c) => !newCountries.includes(c))].slice(
    0,
    REPLAY_STAMPS,
  );

  const lines: ReplayLine[] = [
    { key: 'opening', params: { year } },
    { key: 'countries', params: { count: countries.length, continents: continents.length } },
  ];
  const first = newCountries[0];
  if (first)
    lines.push({ key: 'firstTime', params: { country: first, more: newCountries.length - 1 } });
  if (longest)
    lines.push({
      key: 'longestFlight',
      params: {
        from: longest.from,
        to: longest.to,
        fromCountry: getAirport(longest.from)?.countryCode ?? '',
        toCountry: getAirport(longest.to)?.countryCode ?? '',
        km: Math.round(longest.km),
      },
    });
  if (days > 0) lines.push({ key: 'daysAway', params: { days } });
  lines.push({ key: 'ending', params: {} });

  return {
    year,
    durationMs: REPLAY_MS,
    scenes: REPLAY_SCENES,
    trips: replayTrips,
    countries,
    newCountries,
    continents,
    numbers: {
      trips: replayTrips.length,
      countries: countries.length,
      newCountries: newCountries.length,
      continents: continents.length,
      km: Math.round(km),
      days,
    },
    photoSlots,
    stamps,
    lines,
  };
}

/** The scene playing at a moment of the video (clamped to the video's length). */
export function replaySceneAt(ms: number): ReplayScene {
  const t = Math.min(Math.max(ms, 0), REPLAY_MS - 1);
  return (
    REPLAY_SCENES.find((s) => t >= s.startMs && t < s.endMs) ??
    (REPLAY_SCENES.at(-1) as ReplayScene)
  );
}

/** Years that can make a Replay: years with at least one dated past trip, newest first. */
export function replayYears(trips: readonly Trip[], today: string): number[] {
  const years = trips
    .filter((t) => tripStatus(t, today) === 'past' && startOf(t))
    .map((t) => Number(startOf(t).slice(0, 4)));
  return [...new Set(years)].sort((a, b) => b - a);
}
