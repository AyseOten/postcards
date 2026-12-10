import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { formatDateRange, tripCountdown } from '@postcards/app';
import {
  getPlaceName,
  tripAirports,
  tripCountries,
  tripDays,
  tripSpan,
  tripStatus,
  type CountryCode,
  type Trip,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';

/**
 * A trip in the phone's list (the owner's Stitch design, 2026-12-10), as on the web: its state
 * (countdown or "Tamamlandı"), title, dates and the countries' codes; ahead, a route strip with
 * the airports or places, stops and flights; undated, its places and stops.
 */
export function TripCard({
  trip,
  today,
  memories = 0,
  spent,
}: {
  trip: Trip;
  today: string;
  memories?: number;
  /** A past trip's spending in the home currency; private, never shared (as on the web). */
  spent?: string;
}) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const status = tripStatus(trip, today);
  const { start, end } = tripSpan(trip);
  const days = tripDays(trip);
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const airports = tripAirports(trip);
  const route = airports.length
    ? airports.join(' → ')
    : trip.stops.map((s) => s.place ?? name(s.countryCode)).join(' → ');
  const countdown = tripCountdown(messages, trip, today);
  const past = status === 'past';
  const undated = status === 'undated';
  const meta = [
    formatDateRange(locale, start, end) ?? messages.trips.datesNone,
    !undated && days ? format(messages.trips.days, { count: days }) : undefined,
    memories ? format(messages.trips.memoriesCount, { count: memories }) : undefined,
    spent,
  ].filter(Boolean);
  const strip = [
    route || undefined,
    trip.stops.length ? format(messages.trips.stopsCount, { count: trip.stops.length }) : undefined,
    !undated && trip.flights.length
      ? format(messages.trips.flightsCount, { count: trip.flights.length })
      : undefined,
  ].filter(Boolean);
  const codes = tripCountries(trip);

  return (
    <Link href={`/trip/${trip.id}`} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={[trip.title, countdown, meta.join(' · ')].filter(Boolean).join(', ')}
        // A child of <Link asChild> takes one style object.
        style={StyleSheet.flatten([styles.card, { backgroundColor: colors.surface }])}
      >
        <View style={styles.top}>
          <View style={styles.text}>
            {past ? (
              <View style={[styles.chip, { backgroundColor: theme.status.visited.chipBackground }]}>
                <Text style={[styles.small, { color: theme.status.visited.chipText }]}>
                  ✓ {messages.trips.done}
                </Text>
              </View>
            ) : countdown ? (
              <View
                style={[styles.chip, { backgroundColor: theme.status.wishlist.chipBackground }]}
              >
                <View style={[styles.dot, { backgroundColor: theme.status.wishlist.mapStroke }]} />
                <Text style={[styles.small, { color: theme.status.wishlist.chipText }]}>
                  {countdown}
                </Text>
              </View>
            ) : null}
            <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
              {trip.title}
            </Text>
            <Text style={[styles.body, { color: colors.textMuted }]}>{meta.join(' · ')}</Text>
          </View>
          {codes.length ? (
            <View style={styles.codes}>
              {codes.slice(0, 3).map((code) => (
                <Text
                  key={code}
                  style={[
                    styles.code,
                    { backgroundColor: colors.background, color: colors.accentText },
                  ]}
                  accessibilityLabel={name(code)}
                >
                  {code}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
        {!past && strip.length ? (
          <View style={[styles.strip, { backgroundColor: colors.mapOcean }]}>
            <Text
              style={[styles.small, styles.stripText, { color: colors.accentText }]}
              numberOfLines={1}
            >
              {strip.join(' · ')}
            </Text>
            {!undated ? (
              <Svg width={56} height={16} viewBox="0 0 64 18" accessible={false}>
                <Path
                  d="M5,13 Q32,2 59,13"
                  fill="none"
                  stroke={theme.status.wishlist.mapStroke}
                  strokeWidth={1.8}
                  strokeDasharray="3 3"
                  strokeLinecap="round"
                />
                <Circle cx={5} cy={13} r={2.2} fill={colors.accentText} />
                <Circle cx={59} cy={13} r={2.2} fill={theme.status.wishlist.mapStroke} />
              </Svg>
            ) : null}
          </View>
        ) : null}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: nativeRadii.xl,
    padding: nativeSpacing.md,
    gap: nativeSpacing.sm + nativeSpacing.xs,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', gap: nativeSpacing.sm },
  text: { flex: 1, gap: nativeSpacing.xs },
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.xs + nativeSpacing.xs / 2,
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
    paddingVertical: nativeSpacing.xs / 2,
  },
  dot: {
    width: nativeSpacing.xs * 1.5,
    height: nativeSpacing.xs * 1.5,
    borderRadius: nativeRadii.full,
  },
  title: nativeTextStyles.titleMd,
  body: nativeTextStyles.bodyMd,
  small: nativeTextStyles.labelSm,
  codes: { flexDirection: 'row', gap: nativeSpacing.xs },
  code: {
    ...nativeTextStyles.labelSm,
    borderRadius: nativeRadii.sm,
    paddingHorizontal: nativeSpacing.xs + nativeSpacing.xs / 2,
    paddingVertical: nativeSpacing.xs / 2,
    overflow: 'hidden',
  },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: nativeSpacing.sm,
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
    paddingVertical: nativeSpacing.sm,
  },
  stripText: { flex: 1 },
});
