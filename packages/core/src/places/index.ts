/**
 * Places for the weather and the local time (Phase 3.5 spec §5.5): each country's capital with
 * its position and IANA time zone, the place to ask the weather for on a trip, the time there,
 * and a day-by-day summary of a MET Norway forecast. Pure: Intl only, no network.
 */
import type { CountryCode } from '../types';
import { tripSpan, type Trip } from '../trips';
import { CAPITALS } from './capitals.generated';

export type { CapitalRow } from './types';

export interface Capital {
  lat: number;
  lon: number;
  timeZone: string;
  name: { en: string; tr: string };
}

export function capitalOf(code: CountryCode): Capital | undefined {
  const row = CAPITALS[code];
  if (!row) return undefined;
  const [lat, lon, timeZone, en, tr] = row;
  return { lat, lon, timeZone, name: { en, tr: tr || en } };
}

/** Minutes ahead of UTC in a time zone at a moment ("Asia/Tokyo" → 540). */
export function utcOffsetMinutes(timeZone: string, at: Date): number {
  // The wall clock in the zone, read as if it were UTC, minus the moment itself. Only plain date
  // and time parts: the phone's engine (Hermes) lacks timeZoneName "longOffset" (2026-12-10).
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    }).formatToParts(at);
    const get = (type: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find((p) => p.type === type)?.value ?? NaN);
    const wall = Date.UTC(
      get('year'),
      get('month') - 1,
      get('day'),
      get('hour') % 24,
      get('minute'),
    );
    const minute = Math.floor(at.getTime() / 60_000) * 60_000;
    const offset = Math.round((wall - minute) / 60_000);
    return Number.isFinite(offset) ? offset : 0;
  } catch {
    return 0;
  }
}

/** Hours between two zones at a moment: +6 means the destination is six hours ahead. */
export function hoursAhead(destination: string, home: string, at: Date): number {
  return (utcOffsetMinutes(destination, at) - utcOffsetMinutes(home, at)) / 60;
}

/** "YYYY-MM-DD" of a moment in a time zone. */
export function dayIn(timeZone: string, at: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(at);
}

/** An airport as the weather needs it (from @postcards/core/airports, passed in). */
export interface AirportPoint {
  lat: number;
  lon: number;
  city: string;
  countryCode: string;
}

export interface WeatherPlace {
  countryCode: CountryCode;
  lat: number;
  lon: number;
  /** The airport's city or the capital; for "Tokyo 21:40". */
  name: string;
  /** The capital's zone (one per country in v1). */
  timeZone: string;
}

/**
 * Where to ask the weather for: the trip's next stop (or its first), at the airport a flight
 * lands at in that country, else at its capital. Undefined without a stop or a flight, or for
 * Antarctica.
 */
export function weatherPlace(
  trip: Trip,
  today: string,
  locale: 'tr' | 'en',
  airport: (code: string) => AirportPoint | undefined = () => undefined,
): WeatherPlace | undefined {
  const next =
    trip.stops.find((s) => (s.departure ?? s.arrival ?? '9999') >= today) ?? trip.stops[0];
  const country =
    next?.countryCode ??
    (trip.flights[0] ? (airport(trip.flights[0].to)?.countryCode as CountryCode) : undefined);
  if (!country) return undefined;
  const capital = capitalOf(country);
  if (!capital) return undefined;
  const landing = trip.flights
    .map((f) => airport(f.to))
    .find((a) => a !== undefined && a.countryCode === country);
  if (landing) {
    // Airports near the capital carry their own town's name (Narita for Tokyo): say the capital.
    const nearCapital = kmBetween(landing, capital) < 100;
    const city = locale === 'tr' ? (TURKISH_CITY[landing.city] ?? landing.city) : landing.city;
    return {
      countryCode: country,
      lat: landing.lat,
      lon: landing.lon,
      name: nearCapital ? capital.name[locale] : city,
      timeZone: capital.timeZone,
    };
  }
  return {
    countryCode: country,
    lat: capital.lat,
    lon: capital.lon,
    name: capital.name[locale],
    timeZone: capital.timeZone,
  };
}

/** Great-circle distance in km. */
function kmBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** The airport list spells cities in English; a few need their Turkish spelling. */
const TURKISH_CITY: Readonly<Record<string, string>> = { Istanbul: 'İstanbul', Izmir: 'İzmir' };

/** MET Norway forecasts reach about nine days ahead. */
export const FORECAST_DAYS = 9;

/** The trip's days that a forecast made today can cover (none before or after the window). */
export function forecastDays(trip: Trip, today: string): string[] {
  const { start, end } = tripSpan(trip);
  if (!start) return [];
  const last = addDays(today, FORECAST_DAYS - 1);
  const from = start > today ? start : today;
  const to = (end ?? start) < last ? (end ?? start) : last;
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  return days;
}

function addDays(day: string, n: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}

export type WeatherIcon = 'sun' | 'partly' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm';

/** MET Norway's symbol codes ("lightrainshowers_day") → our seven icons. */
export function weatherIcon(symbol: string): WeatherIcon {
  const s = symbol.replace(/_(day|night|polartwilight)$/, '');
  if (s.includes('thunder')) return 'storm';
  if (s.includes('snow') || s.includes('sleet')) return 'snow';
  if (s.includes('rain')) return 'rain';
  if (s === 'fog') return 'fog';
  if (s === 'cloudy') return 'cloud';
  if (s === 'partlycloudy' || s === 'fair') return s === 'fair' ? 'sun' : 'partly';
  return 'sun';
}

const SEVERITY: Record<WeatherIcon, number> = {
  sun: 0,
  partly: 1,
  cloud: 2,
  fog: 3,
  rain: 4,
  snow: 5,
  storm: 6,
};

/** The fields of a MET Norway "complete" time step that we keep (the route trims the rest). */
export interface ForecastStep {
  /** ISO time (UTC). */
  time: string;
  temp?: number;
  /** next_6_hours (else next_1_hours) symbol code. */
  symbol?: string;
  /** next_6_hours probability of precipitation, 0–100 (MET gives it for the Nordics only). */
  rain?: number;
  /** next_6_hours precipitation amount, mm. */
  mm?: number;
}

export interface ForecastDay {
  date: string;
  icon: WeatherIcon;
  high: number;
  low: number;
  /** Chance of rain, 0–100, rounded to tens; only where MET Norway gives it. */
  rain?: number;
  /** Expected precipitation over the day, mm, one decimal. */
  mm: number;
}

/**
 * One line per asked day from MET Norway's steps, in the place's time zone: the highest and
 * lowest temperature, the most severe daytime sky (06–18) and the highest chance of rain. Days
 * without data are left out.
 */
export function summarizeForecast(
  steps: readonly ForecastStep[],
  timeZone: string,
  days: readonly string[],
): ForecastDay[] {
  const wanted = new Set(days);
  const byDay = new Map<string, ForecastStep[]>();
  for (const step of steps) {
    const at = new Date(step.time);
    const day = dayIn(timeZone, at);
    if (!wanted.has(day)) continue;
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day)?.push(step);
  }
  const out: ForecastDay[] = [];
  for (const day of days) {
    const list = byDay.get(day);
    const temps = list?.map((s) => s.temp).filter((t): t is number => t !== undefined) ?? [];
    if (!list || temps.length === 0) continue;
    const hour = (s: ForecastStep) =>
      Number(
        new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(
          new Date(s.time),
        ),
      );
    const daytime = list.filter((s) => s.symbol && hour(s) >= 6 && hour(s) < 18);
    const skies = (daytime.length ? daytime : list.filter((s) => s.symbol)).map((s) =>
      weatherIcon(s.symbol ?? ''),
    );
    const icon = skies.reduce<WeatherIcon>(
      (worst, i) => (SEVERITY[i] > SEVERITY[worst] ? i : worst),
      'sun',
    );
    const chances = list.map((s) => s.rain).filter((r): r is number => r !== undefined);
    // Six-hour amounts, each window starting where the last one ended, add up to the day without
    // overlap, whether MET's steps are hourly (the first days) or six-hourly (later).
    let mm = 0;
    let next = -Infinity;
    for (const step of [...list].sort((x, y) => x.time.localeCompare(y.time))) {
      const at = Date.parse(step.time);
      if (step.mm === undefined || at < next) continue;
      mm += step.mm;
      next = at + 6 * 3600_000;
    }
    out.push({
      date: day,
      icon,
      high: Math.round(Math.max(...temps)),
      low: Math.round(Math.min(...temps)),
      ...(chances.length ? { rain: Math.round(Math.max(...chances) / 10) * 10 } : {}),
      mm: Math.round(mm * 10) / 10,
    });
  }
  return out;
}

/** The MET Norway step fields we read (Locationforecast 2.0 "complete"). */
interface MetStep {
  time?: unknown;
  data?: {
    instant?: { details?: { air_temperature?: unknown } };
    next_1_hours?: { summary?: { symbol_code?: unknown } };
    next_6_hours?: {
      summary?: { symbol_code?: unknown };
      details?: { probability_of_precipitation?: unknown; precipitation_amount?: unknown };
    };
  };
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);

/** MET Norway's answer → our small steps; anything unexpected is skipped, never thrown. */
export function parseMetForecast(raw: unknown): ForecastStep[] {
  const series = (raw as { properties?: { timeseries?: unknown } } | null)?.properties?.timeseries;
  if (!Array.isArray(series)) return [];
  const steps: ForecastStep[] = [];
  for (const item of series as MetStep[]) {
    const time = str(item?.time);
    if (!time || Number.isNaN(Date.parse(time))) continue;
    const d = item.data;
    const temp = num(d?.instant?.details?.air_temperature);
    const symbol =
      str(d?.next_6_hours?.summary?.symbol_code) ?? str(d?.next_1_hours?.summary?.symbol_code);
    const rain = num(d?.next_6_hours?.details?.probability_of_precipitation);
    const mm = num(d?.next_6_hours?.details?.precipitation_amount);
    steps.push({
      time,
      ...(temp !== undefined ? { temp } : {}),
      ...(symbol ? { symbol } : {}),
      ...(rain !== undefined ? { rain } : {}),
      ...(mm !== undefined ? { mm } : {}),
    });
  }
  return steps;
}

/**
 * A typed time made tidy: "1530" → "15:30", "9" → "09:00", "9:5" → "09:05", "" → "".
 * Undefined when it is not a time of day.
 */
export function cleanTime(input: string): string | undefined {
  const text = input.trim();
  if (text === '') return '';
  let hours: number;
  let minutes: number;
  const parts = /^(\d{1,2})[:.,\s](\d{1,2})$/.exec(text);
  if (parts) {
    hours = Number(parts[1]);
    minutes = Number(parts[2]);
  } else if (/^\d{1,4}$/.test(text)) {
    hours = Number(text.length <= 2 ? text : text.slice(0, text.length - 2));
    minutes = text.length <= 2 ? 0 : Number(text.slice(-2));
  } else {
    return undefined;
  }
  if (hours > 23 || minutes > 59) return undefined;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}
