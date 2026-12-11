import { Link } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDateRange, tripCountdown } from '@postcards/app';
import {
  flagEmoji,
  getPlaceName,
  tripAirports,
  tripCountries,
  tripDays,
  tripSpan,
  tripStatus,
  type CountryCode,
  type Trip,
} from '@postcards/core';
import { cardPhoto, getCountryFacts } from '@postcards/core/facts';
import { format } from '@postcards/i18n';
import { nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { photoSource } from '../photos';
import { useTheme } from '../theme';
import { Icon } from '../ui/Icon';

/**
 * A trip in the phone's list, as in the owner's Stitch "Seyahatlerin" design (2026-12-11): a
 * countdown or "Tamamlandı" chip with the flag, the title, the dates, the first country's photo
 * on the right, and ahead a pale route strip ("IST → NRT → IST · 4 durak · 2 uçuş").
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
  const countdown = tripCountdown(messages, trip, today);
  const past = status === 'past';
  const codes = tripCountries(trip);
  const photo = codes[0] ? getCountryFacts(codes[0]).photo : undefined;
  const meta = [
    formatDateRange(locale, start, end) ?? messages.trips.datesNone,
    !past && days ? format(messages.trips.days, { count: days }) : undefined,
    past && memories ? format(messages.trips.memoriesCount, { count: memories }) : undefined,
    spent,
  ].filter(Boolean);
  const airports = tripAirports(trip);
  const route = airports.length
    ? airports.join(' → ')
    : trip.stops.map((s) => s.place ?? name(s.countryCode)).join(' → ');
  const strip = [
    route,
    trip.stops.length ? format(messages.trips.stopsCount, { count: trip.stops.length }) : undefined,
    trip.flights.length
      ? format(messages.trips.flightsCount, { count: trip.flights.length })
      : undefined,
  ].filter(Boolean);

  return (
    <Link href={`/trip/${trip.id}`} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={[trip.title, countdown, meta.join(' · ')].filter(Boolean).join(', ')}
        // A child of <Link asChild> takes one style object.
        style={StyleSheet.flatten([
          styles.card,
          { backgroundColor: colors.surface, shadowColor: colors.primary },
        ])}
      >
        <View style={styles.top}>
          <View style={styles.text}>
            <View style={styles.chipRow}>
              {past ? (
                <View
                  style={[styles.chip, { backgroundColor: theme.status.visited.chipBackground }]}
                >
                  <Icon name="check-circle" size={13} color={theme.status.visited.chipText} />
                  <Text style={[styles.small, { color: theme.status.visited.chipText }]}>
                    {messages.trips.done}
                  </Text>
                </View>
              ) : countdown ? (
                <View
                  style={[styles.chip, { backgroundColor: theme.status.wishlist.chipBackground }]}
                >
                  <View
                    style={[styles.dot, { backgroundColor: theme.status.wishlist.mapStroke }]}
                  />
                  <Text style={[styles.small, { color: colors.accentText }]}>{countdown}</Text>
                </View>
              ) : null}
              {codes.slice(0, 3).map((code) => (
                <Text key={code} style={styles.flag} accessibilityLabel={name(code)}>
                  {flagEmoji(code) ?? code}
                </Text>
              ))}
            </View>
            <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
              {trip.title}
            </Text>
            <Text style={[styles.body, { color: colors.textMuted }]}>{meta.join(' · ')}</Text>
          </View>
          {photo ? (
            <Image
              source={photoSource(cardPhoto(photo, 500))}
              style={[styles.photo, { backgroundColor: colors.surfaceMuted }]}
              accessibilityIgnoresInvertColors
            />
          ) : null}
          {past || !photo ? <Icon name="chevron-right" size={20} color={colors.textMuted} /> : null}
        </View>
        {!past && strip.length ? (
          <View style={[styles.strip, { backgroundColor: colors.mapOcean }]}>
            <Text
              style={[styles.small, styles.stripText, { color: colors.accentText }]}
              numberOfLines={1}
            >
              {strip.join(' · ')}
            </Text>
            <Icon name="chevron-right" size={18} color={colors.textMuted} />
          </View>
        ) : null}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  // The design's card: 20 radius, 16 padding, a soft navy shadow (0 2px 12px, 6%).
  card: {
    borderRadius: 20,
    padding: nativeSpacing.md,
    gap: 12,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, gap: nativeSpacing.xs },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: nativeRadii.full,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  flag: { fontSize: 14, lineHeight: 18 },
  title: nativeTextStyles.titleMd,
  body: nativeTextStyles.bodyMd,
  small: nativeTextStyles.labelSm,
  photo: { width: 64, height: 64, borderRadius: 16 },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: nativeSpacing.sm,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: nativeSpacing.sm,
  },
  stripText: { flex: 1 },
});
