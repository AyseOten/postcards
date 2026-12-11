import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDateRange, tripCountdown } from '@postcards/app';
import {
  flagEmoji,
  getPlaceName,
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
  const countdown = tripCountdown(messages, trip, today);
  const past = status === 'past';
  const undated = status === 'undated';
  const meta = [
    formatDateRange(locale, start, end) ?? messages.trips.datesNone,
    !undated && days ? format(messages.trips.days, { count: days }) : undefined,
    memories ? format(messages.trips.memoriesCount, { count: memories }) : undefined,
    spent,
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
              {/* Flags, not "MV" in a box (2026-12-11, the owner). */}
              {codes.slice(0, 3).map((code) => (
                <Text key={code} style={styles.flag} accessibilityLabel={name(code)}>
                  {flagEmoji(code) ?? code}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
        {/* No route strip under each trip (2026-12-11: the owner found it busy). */}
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
  // On top, not stretched down the card's height.
  codes: { flexDirection: 'row', gap: 2, alignSelf: 'flex-start' },
  flag: { fontSize: 22, lineHeight: 28 },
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
