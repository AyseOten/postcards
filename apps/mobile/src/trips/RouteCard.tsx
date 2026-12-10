import { StyleSheet, Text, View } from 'react-native';
import { formatDateRange } from '@postcards/app';
import { getPlaceName, tripRoute, type CountryCode, type Trip } from '@postcards/core';
import { flightKm } from '@postcards/core/airports';
import { format } from '@postcards/i18n';
import { nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { Card } from '../ui/Card';

/**
 * "Rota" (the owner's Stitch design): stops numbered in order, each dated flight before the stop
 * it arrives at (`tripRoute`, shared with the web). Adding and editing stops and flights come in
 * the next part of the phone's trip page.
 */
export function RouteCard({ trip }: { trip: Trip }) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const number = new Intl.NumberFormat(locale);
  const route = tripRoute(trip);
  const summary = [
    trip.stops.length ? format(messages.trips.stopsCount, { count: trip.stops.length }) : undefined,
    trip.flights.length
      ? format(messages.trips.flightsCount, { count: trip.flights.length })
      : undefined,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Card title={messages.trips.route} summary={summary || undefined}>
      {route.length === 0 ? (
        <Text style={[styles.body, { color: colors.textMuted }]}>{messages.trips.noRoute}</Text>
      ) : (
        route.map((entry) => {
          if (entry.kind === 'flight') {
            const { flight } = entry;
            const km = flightKm(flight.from, flight.to);
            return (
              <View key={flight.id} style={styles.row}>
                <View style={[styles.badge, { backgroundColor: colors.surfaceMuted }]}>
                  <Text style={[styles.small, { color: colors.accentText }]} accessible={false}>
                    ✈
                  </Text>
                </View>
                <View style={styles.text}>
                  <Text style={[styles.body, { color: colors.text }]}>
                    {[
                      `${flight.from} → ${flight.to}`,
                      flight.date ? formatDateRange(locale, flight.date) : undefined,
                      flight.flightNumber,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  {km ? (
                    <Text style={[styles.small, { color: colors.textMuted }]}>
                      {number.format(Math.round(km))} km
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          }
          const { stop, index } = entry;
          return (
            <View key={stop.id} style={styles.row}>
              <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                <Text style={[styles.small, { color: colors.onPrimary }]}>{index + 1}</Text>
              </View>
              <View style={styles.text}>
                <Text style={[styles.title, { color: colors.accentText }]}>
                  {stop.place ?? name(stop.countryCode)}
                </Text>
                <Text style={[styles.small, { color: colors.textMuted }]}>
                  {[
                    stop.place ? name(stop.countryCode) : undefined,
                    formatDateRange(locale, stop.arrival, stop.departure),
                    stop.transport ? messages.trips.transports[stop.transport] : undefined,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
            </View>
          );
        })
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.sm + nativeSpacing.xs },
  badge: {
    width: nativeSpacing.lg + nativeSpacing.xs,
    height: nativeSpacing.lg + nativeSpacing.xs,
    borderRadius: nativeRadii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: nativeSpacing.xs / 2 },
  title: nativeTextStyles.titleMd,
  body: nativeTextStyles.bodyMd,
  small: nativeTextStyles.labelSm,
});
