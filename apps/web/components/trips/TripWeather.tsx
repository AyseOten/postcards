'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  forecastDays,
  hoursAhead,
  summarizeForecast,
  weatherPlace,
  type ForecastDay,
  type ForecastStep,
  type Trip,
  type WeatherIcon,
} from '@postcards/core';
import { getAirport } from '@postcards/core/airports';
import { WEATHER_FRESH_MS, type WeatherRepository } from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { useLocale, useMessages } from '../I18nProvider';
import { CardTitle } from './CardTitle';
import styles from './TripWeather.module.css';

type Load = { state: 'loading' } | { state: 'ready'; steps: ForecastStep[] } | { state: 'failed' };

/** The forecast for a place: the cache when it is fresh, else /api/weather, else the stale cache. */
async function loadForecast(
  repository: WeatherRepository,
  lat: number,
  lon: number,
  now: Date,
): Promise<ForecastStep[] | undefined> {
  const cached = await repository.get(lat, lon);
  if (cached && now.getTime() - Date.parse(cached.at) < WEATHER_FRESH_MS) return cached.steps;
  try {
    const response = await fetch(`/api/weather?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`);
    if (!response.ok) throw new Error(String(response.status));
    const { steps } = (await response.json()) as { steps: ForecastStep[] };
    await repository.set(lat, lon, { at: now.toISOString(), steps });
    return steps;
  } catch {
    // Offline or MET is down: an older forecast is better than none.
    return cached?.steps;
  }
}

/**
 * "Hava ve saat" (Phase 3.5 spec §5.5, Stitch 2026-12-09): the local time and its difference,
 * and the forecast for the trip's days within MET Norway's nine days. Only a rounded position
 * leaves the device.
 */
export function TripWeather({
  trip,
  today,
  repository,
}: {
  trip: Trip;
  /** "YYYY-MM-DD" */
  today: string;
  repository: WeatherRepository;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const t = messages.weather;
  const place = useMemo(
    () =>
      weatherPlace(trip, today, locale, (code) => {
        const a = getAirport(code);
        return a && { lat: a.lat, lon: a.lon, city: a.city, countryCode: a.countryCode };
      }),
    [trip, today, locale],
  );
  const days = useMemo(() => forecastDays(trip, today), [trip, today]);
  // The time is drawn after mounting (the server does not know the visitor's zone), then every
  // minute.
  const [now, setNow] = useState<Date>();
  const [load, setLoad] = useState<Load>({ state: 'loading' });

  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const lat = place?.lat;
  const lon = place?.lon;
  const wanted = days.length > 0;
  useEffect(() => {
    if (lat === undefined || lon === undefined || !wanted) return;
    let active = true;
    void loadForecast(repository, lat, lon, new Date()).then((steps) => {
      if (!active) return;
      setLoad(steps ? { state: 'ready', steps } : { state: 'failed' });
      if (steps) track({ name: 'weather_viewed' });
    });
    return () => {
      active = false;
    };
  }, [repository, lat, lon, wanted]);

  if (!place) return null;

  const forecast: ForecastDay[] =
    load.state === 'ready' ? summarizeForecast(load.steps, place.timeZone, days) : [];
  const home = now ? Intl.DateTimeFormat().resolvedOptions().timeZone : undefined;
  const diff = now && home ? hoursAhead(place.timeZone, home, now) : undefined;
  const clock =
    now &&
    new Intl.DateTimeFormat(locale, {
      timeZone: place.timeZone,
      hour: '2-digit',
      minute: '2-digit',
    }).format(now);
  // "Pzt 21", the weekday first as in the design (Intl puts the day first in Turkish).
  const weekday = (date: string) => {
    const at = new Date(`${date}T00:00:00Z`);
    const name = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(at);
    return `${name} ${at.getUTCDate()}`;
  };
  const number = (n: number) => n.toLocaleString(locale);

  return (
    <section className={styles.card} aria-labelledby="trip-weather">
      <div className={styles.head}>
        <CardTitle icon="weather">
          <h2 id="trip-weather" className={styles.title}>
            {t.title}
          </h2>
        </CardTitle>
        {clock && diff !== undefined && (
          <span className={styles.clock}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="12" cy="12" r="8.5" />
              <path d="M12 7.5V12l3 2" />
            </svg>
            {[
              `${place.name} ${clock}`,
              diff === 0
                ? t.sameTime
                : format(t.difference, {
                    hours: `${diff > 0 ? '+' : '−'}${number(Math.abs(diff))}`,
                  }),
            ].join(' · ')}
          </span>
        )}
      </div>

      {!wanted ? (
        <p className={styles.note}>{t.later}</p>
      ) : load.state === 'loading' ? (
        <p className={styles.note} aria-live="polite">
          {t.loading}
        </p>
      ) : forecast.length === 0 ? (
        <p className={styles.note}>{t.failed}</p>
      ) : (
        <ul className={styles.days} style={{ ['--days' as string]: forecast.length }}>
          {forecast.map((day) => (
            <li key={day.date} className={styles.day}>
              <span className={styles.weekday}>{weekday(day.date)}</span>
              <Icon icon={day.icon} label={t.icons[day.icon]} />
              <span className={styles.temps}>
                {format(t.temps, { high: number(day.high), low: number(day.low) })}
              </span>
              <span className={styles.rain}>
                {day.rain !== undefined
                  ? format(t.chance, { value: number(day.rain) })
                  : format(t.mm, {
                      value: day.mm.toLocaleString(locale, { maximumFractionDigits: 1 }),
                    })}
              </span>
            </li>
          ))}
        </ul>
      )}

      {wanted && (
        <a
          className={styles.credit}
          href="https://www.met.no/en"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.credit}
        </a>
      )}
    </section>
  );
}

/** Our own seven icons in the app's line style (spec §5.5: not MET's symbols). */
function Icon({ icon, label }: { icon: WeatherIcon; label: string }) {
  const sun = (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  );
  const cloud = <path d="M7 18.5a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.6 1.5 3.3 3.3 0 0 1-.2 6.5Z" />;
  const shapes: Record<WeatherIcon, ReactNode> = {
    sun,
    partly: (
      <>
        <circle cx="9" cy="9" r="3" />
        <path d="M9 3v1.2M3 9h1.2M4.8 4.8l.9.9M13.2 4.8l-.9.9" />
        <path d="M9.5 19.5a3.5 3.5 0 0 1-.3-7 4.8 4.8 0 0 1 9.2 1.3 2.9 2.9 0 0 1-.2 5.7Z" />
      </>
    ),
    cloud,
    fog: (
      <>
        <path d="M7 14.5a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.6 1.5 3.3 3.3 0 0 1-.2 6.5" />
        <path d="M5 17.5h14M7 20.5h10" />
      </>
    ),
    rain: (
      <>
        <path d="M7 15.5a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.6 1.5 3.3 3.3 0 0 1-.2 6.5Z" />
        <path d="m9 18-1 2.5M13 18l-1 2.5M17 18l-1 2.5" />
      </>
    ),
    snow: (
      <>
        <path d="M7 15.5a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.6 1.5 3.3 3.3 0 0 1-.2 6.5Z" />
        <path d="M9 19h.01M12 21h.01M15 19h.01" />
      </>
    ),
    storm: (
      <>
        <path d="M7 15.5a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.6 1.5 3.3 3.3 0 0 1-.2 6.5Z" />
        <path d="m12.5 14-2 4h3l-2 4" />
      </>
    ),
  };
  return (
    <svg
      className={styles.icon}
      data-icon={icon}
      viewBox="0 0 24 24"
      role="img"
      aria-label={label}
      focusable="false"
    >
      {shapes[icon]}
    </svg>
  );
}
