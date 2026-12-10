import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDateRange, tripCountdown } from '@postcards/app';
import {
  getPlaceName,
  tripCountries,
  tripDatesToFit,
  tripDays,
  tripSpan,
  tripStatus,
  type CountryCode,
  type Trip,
} from '@postcards/core';
import { getAirport } from '@postcards/core/airports';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { Button } from '../ui/Button';
import { RangeCalendar } from '../ui/RangeCalendar';
import { showMenu } from '../ui/ActionMenu';

const TURKISH_CITY: Readonly<Record<string, string>> = { Istanbul: 'İstanbul', Izmir: 'İzmir' };

/**
 * The trip page's header card (the owner's Stitch design): countdown or "Tamamlandı", the
 * countries, title, "11–13 Ara 2026 · 2 gece · İstanbul çıkışlı", ⋯ in the corner, the dates form
 * and the warning when the route does not fit the dates.
 */
export function TripHeader({
  trip,
  today,
  editingDates,
  onEditDates,
  onSaveDates,
  onDelete,
  onCalendar,
}: {
  trip: Trip;
  today: string;
  editingDates: boolean;
  onEditDates: (editing: boolean) => void;
  /** Returns the save, so the button shows it is working. */
  onSaveDates: (dates: { start?: string; end?: string }) => unknown;
  onDelete: () => void;
  /** "Takvime ekle": the trip and its dated flights. */
  onCalendar: () => void;
}) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const status = tripStatus(trip, today);
  const { start, end } = tripSpan(trip);
  const days = tripDays(trip);
  const countdown = tripCountdown(messages, trip, today);
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const city = trip.flights[0] ? getAirport(trip.flights[0].from)?.city : undefined;
  const departure = city && locale === 'tr' ? (TURKISH_CITY[city] ?? city) : city;
  const fit = tripDatesToFit(trip);
  const [draft, setDraft] = useState<{ start?: string; end?: string }>({
    ...(trip.start ? { start: trip.start } : {}),
    ...(trip.end ? { end: trip.end } : {}),
  });

  const menu = () =>
    showMenu(trip.title, undefined, [
      { text: messages.trips.edit, onPress: () => onEditDates(true) },
      // As on the web: only a trip with dates can go into a calendar.
      ...(trip.start ? [{ text: messages.trips.calendar, onPress: onCalendar }] : []),
      { text: messages.trips.deleteTrip, style: 'destructive', onPress: onDelete },
      { text: messages.trips.cancel, style: 'cancel' },
    ]);

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <View style={styles.top}>
        <View style={styles.chips}>
          {status === 'past' ? (
            <Text
              style={[
                styles.chip,
                {
                  backgroundColor: theme.status.visited.chipBackground,
                  color: theme.status.visited.chipText,
                },
              ]}
            >
              ✓ {messages.trips.done}
            </Text>
          ) : countdown ? (
            <Text
              style={[
                styles.chip,
                {
                  backgroundColor: theme.status.wishlist.chipBackground,
                  color: theme.status.wishlist.chipText,
                },
              ]}
            >
              {countdown}
            </Text>
          ) : null}
          {tripCountries(trip).map((code) => (
            <Text
              key={code}
              style={[styles.chip, { backgroundColor: colors.background, color: colors.textMuted }]}
            >
              {name(code)}
            </Text>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={format(messages.trips.actions, { item: trip.title })}
          onPress={menu}
          style={[styles.more, { backgroundColor: colors.surfaceMuted }]}
        >
          <Text style={[styles.title2, { color: colors.accentText }]} accessible={false}>
            ⋯
          </Text>
        </Pressable>
      </View>
      <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
        {trip.title}
      </Text>
      <Text style={[styles.body, { color: colors.textMuted }]}>
        {[
          formatDateRange(locale, start, end) ?? messages.trips.datesNone,
          days && days > 1
            ? format(messages.trips.nights, { count: days - 1 })
            : days
              ? format(messages.trips.days, { count: days })
              : undefined,
          departure ? format(messages.trips.departsFrom, { city: departure }) : undefined,
        ]
          .filter(Boolean)
          .join(' · ')}
      </Text>

      {editingDates ? (
        <View style={styles.form}>
          <Text style={[styles.body, { color: colors.text }]}>
            {messages.trips.start}: {draft.start ? formatDateRange(locale, draft.start) : '—'} ·{' '}
            {messages.trips.end}: {draft.end ? formatDateRange(locale, draft.end) : '—'}
          </Text>
          <RangeCalendar start={draft.start} end={draft.end} onChange={setDraft} />
          {draft.start ? (
            <View style={styles.left}>
              <Button label={messages.trips.clearDate} kind="text" onPress={() => setDraft({})} />
            </View>
          ) : null}
          <View style={styles.buttons}>
            <Button label={messages.trips.cancel} onPress={() => onEditDates(false)} />
            <Button label={messages.trips.save} kind="primary" onPress={() => onSaveDates(draft)} />
          </View>
        </View>
      ) : !start ? (
        <View style={styles.left}>
          <Button label={`+ ${messages.trips.addDates}`} onPress={() => onEditDates(true)} />
        </View>
      ) : null}

      {fit && !editingDates ? (
        <View
          style={[styles.warning, { backgroundColor: theme.status.wishlist.chipBackground }]}
          accessibilityRole="alert"
        >
          <Text style={[styles.title2, { color: colors.accentText }]}>
            {messages.trips.datesMismatch}
          </Text>
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {format(messages.trips.datesOutside, {
              range: formatDateRange(locale, fit.start, fit.end) ?? '',
            })}
          </Text>
          <View style={styles.left}>
            <Button
              label={messages.trips.datesUpdate}
              onPress={() => onSaveDates({ start: fit.start, end: fit.end })}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: nativeRadii.xl, padding: nativeSpacing.md, gap: nativeSpacing.sm },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: nativeSpacing.sm },
  chips: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: nativeSpacing.xs + nativeSpacing.xs / 2,
  },
  chip: {
    ...nativeTextStyles.labelSm,
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
    paddingVertical: nativeSpacing.xs / 2,
    overflow: 'hidden',
  },
  more: {
    width: nativeMinTapSize - nativeSpacing.sm,
    height: nativeMinTapSize - nativeSpacing.sm,
    borderRadius: nativeRadii.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: nativeTextStyles.headlineSm,
  title2: nativeTextStyles.titleMd,
  body: nativeTextStyles.bodyMd,
  small: nativeTextStyles.labelSm,
  form: { gap: nativeSpacing.sm },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpacing.sm },
  left: { flexDirection: 'row' },
  warning: {
    borderRadius: nativeRadii.lg,
    padding: nativeSpacing.sm + nativeSpacing.xs,
    gap: nativeSpacing.xs + nativeSpacing.xs / 2,
  },
});
