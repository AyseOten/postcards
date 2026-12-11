import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  forecastDays,
  hoursAhead,
  summarizeForecast,
  weatherPlace,
  type ForecastStep,
  type Trip,
} from '@postcards/core';
import { getAirport } from '@postcards/core/airports';
import { WEATHER_FRESH_MS } from '@postcards/data';
import { format } from '@postcards/i18n';
import { nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { weather } from '../repositories';
import { apiUrl } from '../api';
import { useTheme } from '../theme';
import { Card } from '../ui/Card';

type Load = { state: 'loading' } | { state: 'ready'; steps: ForecastStep[] } | { state: 'failed' };

/** The cache when fresh, else the web's /api/weather (MET Norway behind it), else the stale cache. */
export async function loadForecast(
  lat: number,
  lon: number,
  now: Date,
): Promise<ForecastStep[] | undefined> {
  const cached = await weather.get(lat, lon);
  if (cached && now.getTime() - Date.parse(cached.at) < WEATHER_FRESH_MS) return cached.steps;
  try {
    const response = await fetch(
      apiUrl(`/api/weather?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`),
    );
    if (!response.ok) throw new Error(String(response.status));
    const { steps } = (await response.json()) as { steps: ForecastStep[] };
    await weather.set(lat, lon, { at: now.toISOString(), steps });
    return steps;
  } catch {
    return cached?.steps;
  }
}

/**
 * "Hava ve saat" on the phone (Phase 3.5 spec §5.5, the owner's Stitch design): the local time
 * and its difference, and the forecast for the trip's days within MET Norway's nine days. Only
 * a rounded position leaves the phone, to our own server.
 */
export function WeatherCard({ trip, today }: { trip: Trip; today: string }) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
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
  const [now, setNow] = useState(() => new Date());
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const lat = place?.lat;
  const lon = place?.lon;
  const wanted = days.length > 0;
  useEffect(() => {
    if (lat === undefined || lon === undefined || !wanted) return;
    let active = true;
    void loadForecast(lat, lon, new Date()).then((steps) => {
      if (active) setLoad(steps ? { state: 'ready', steps } : { state: 'failed' });
    });
    return () => {
      active = false;
    };
  }, [lat, lon, wanted]);
  if (!place) return null;

  const forecast =
    load.state === 'ready' ? summarizeForecast(load.steps, place.timeZone, days) : [];
  const home = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const diff = hoursAhead(place.timeZone, home, now);
  const clock = new Intl.DateTimeFormat(locale, {
    timeZone: place.timeZone,
    hour: '2-digit',
    minute: '2-digit',
  }).format(now);
  const number = (n: number) => n.toLocaleString(locale);
  const weekday = (date: string) => {
    const at = new Date(`${date}T00:00:00Z`);
    return `${new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(at)} ${at.getUTCDate()}`;
  };
  const first = forecast[0];
  const summary = [
    `${place.name} ${clock}`,
    diff === 0
      ? t.sameTime
      : format(t.difference, { hours: `${diff > 0 ? '+' : '−'}${number(Math.abs(diff))}` }),
    first ? format(t.temps, { high: number(first.high), low: number(first.low) }) : undefined,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Card icon="weather" title={t.title} collapsible summary={summary}>
      {!wanted ? (
        <Text style={[styles.small, { color: colors.textMuted }]}>{t.later}</Text>
      ) : load.state === 'loading' ? (
        <Text style={[styles.small, { color: colors.textMuted }]}>{t.loading}</Text>
      ) : forecast.length === 0 ? (
        <Text style={[styles.small, { color: colors.textMuted }]}>{t.failed}</Text>
      ) : (
        <View style={styles.days}>
          {forecast.map((day) => (
            <View
              key={day.date}
              style={[styles.day, { backgroundColor: colors.background }]}
              accessible
              accessibilityLabel={`${weekday(day.date)}, ${t.icons[day.icon]}, ${format(t.temps, { high: number(day.high), low: number(day.low) })}`}
            >
              <Text style={[styles.small, { color: colors.textMuted }]}>{weekday(day.date)}</Text>
              <Text style={[styles.small, { color: colors.text }]}>{t.icons[day.icon]}</Text>
              <Text style={[styles.label, { color: colors.accentText }]}>
                {format(t.temps, { high: number(day.high), low: number(day.low) })}
              </Text>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {day.rain !== undefined
                  ? format(t.chance, { value: number(day.rain) })
                  : format(t.mm, {
                      value: day.mm.toLocaleString(locale, { maximumFractionDigits: 1 }),
                    })}
              </Text>
            </View>
          ))}
        </View>
      )}
      {wanted ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => void Linking.openURL('https://www.met.no/en')}
        >
          <Text style={[styles.small, { color: colors.accentText }]}>{t.credit}</Text>
        </Pressable>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.sm },
  day: {
    flexGrow: 1,
    flexBasis: '30%',
    alignItems: 'center',
    gap: nativeSpacing.xs / 2,
    borderRadius: nativeRadii.md,
    padding: nativeSpacing.sm,
  },
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
});
