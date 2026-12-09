import type { ForecastStep } from '@postcards/core';
import { browserLocalStorage, type KeyValueStorage } from './storage';

/** localStorage key for the last forecasts (Phase 3.5 spec §4). */
export const WEATHER_STORAGE_KEY = 'postcards.weather.v1';
/** A forecast is asked for again only after an hour (spec §5.5). */
export const WEATHER_FRESH_MS = 60 * 60 * 1000;
/** Places kept: a handful of upcoming trips. */
const KEEP = 8;

export interface CachedForecast {
  /** ISO time it was fetched. */
  at: string;
  steps: ForecastStep[];
}

/**
 * The last MET Norway forecast per place, for offline use and to ask at most once an hour. Only
 * a rounded position and the forecast are kept: nothing about the trip.
 */
export interface WeatherRepository {
  get(lat: number, lon: number): Promise<CachedForecast | undefined>;
  set(lat: number, lon: number, forecast: CachedForecast): Promise<void>;
}

/** Two decimals (about 1 km), the same rounding the server uses. */
export const placeKey = (lat: number, lon: number) => `${lat.toFixed(2)},${lon.toFixed(2)}`;

function parse(raw: unknown): Record<string, CachedForecast> {
  if (typeof raw !== 'object' || raw === null) return {};
  const out: Record<string, CachedForecast> = {};
  for (const [key, value] of Object.entries(raw)) {
    const v = value as Partial<CachedForecast>;
    if (typeof v?.at === 'string' && Array.isArray(v.steps))
      out[key] = { at: v.at, steps: v.steps };
  }
  return out;
}

export class LocalWeatherRepository implements WeatherRepository {
  constructor(
    private readonly getStorage: () => KeyValueStorage | undefined = browserLocalStorage,
  ) {}

  private read(): Record<string, CachedForecast> {
    try {
      const raw = this.getStorage()?.getItem(WEATHER_STORAGE_KEY);
      return raw ? parse(JSON.parse(raw)) : {};
    } catch {
      return {};
    }
  }

  async get(lat: number, lon: number): Promise<CachedForecast | undefined> {
    return this.read()[placeKey(lat, lon)];
  }

  async set(lat: number, lon: number, forecast: CachedForecast): Promise<void> {
    const all = { ...this.read(), [placeKey(lat, lon)]: forecast };
    // The newest few places only.
    const kept = Object.fromEntries(
      Object.entries(all)
        .sort(([, a], [, b]) => b.at.localeCompare(a.at))
        .slice(0, KEEP),
    );
    try {
      this.getStorage()?.setItem(WEATHER_STORAGE_KEY, JSON.stringify(kept));
    } catch {
      // Storage full or blocked: the forecast is simply asked for again.
    }
  }
}
