import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatDateRange, tripCountdown } from '@postcards/app';
import {
  flagEmoji,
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
import { nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { Button } from '../ui/Button';
import { Sheet, SheetActions } from '../ui/Sheet';
import { DateRangeField } from '../ui/DateField';

const TURKISH_CITY: Readonly<Record<string, string>> = { Istanbul: 'İstanbul', Izmir: 'İzmir' };

/**
 * The trip's title on the page's sheet (the owner's 2026-12-10 design): the countries' flags and
 * the countdown (or "Tamamlandı"), the title, "7 May – 30 Eyl 2026 · 146 gün", the dates form and
 * the warning when the route does not fit the dates. The ⋯ menu sits on the map cover.
 */
export function TripHeader({
  trip,
  today,
  editingDates,
  onEditDates,
  onSaveDates,
  onFitDates,
  hideIntro = false,
}: {
  trip: Trip;
  /** The photo hero shows the title, dates and countdown (2026-12-11); only the rest here. */
  hideIntro?: boolean;
  today: string;
  editingDates: boolean;
  onEditDates: (editing: boolean) => void;
  /** Returns the save, so the button shows it is working. */
  onSaveDates: (dates: { start?: string; end?: string }) => unknown;
  /** "Tarihleri güncelle": the page says what changed and offers undo. */
  onFitDates?: (dates: { start: string; end: string }) => unknown;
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

  return (
    <View style={styles.card}>
      {hideIntro ? null : (
        <>
          <View style={styles.top}>
            <Text
              style={styles.flags}
              accessibilityLabel={tripCountries(trip).map(name).join(', ')}
            >
              {tripCountries(trip)
                .map((code) => flagEmoji(code) ?? code)
                .join(' ')}
            </Text>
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
          </View>
          <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
            {trip.title}
          </Text>
          <Text style={[styles.body, { color: colors.textMuted }]}>
            {[
              formatDateRange(locale, start, end) ?? messages.trips.datesNone,
              days ? format(messages.trips.days, { count: days }) : undefined,
              departure ? format(messages.trips.departsFrom, { city: departure }) : undefined,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </>
      )}

      {editingDates ? (
        <Sheet
          visible
          title={messages.trips.addDates}
          dirty={draft.start !== start || draft.end !== end}
          onClose={() => onEditDates(false)}
          actions={
            <SheetActions
              cancelLabel={messages.trips.cancel}
              onCancel={() => onEditDates(false)}
              saveLabel={messages.trips.save}
              onSave={() => onSaveDates(draft)}
            />
          }
        >
          <DateRangeField
            startLabel={messages.trips.start}
            endLabel={messages.trips.end}
            start={draft.start}
            end={draft.end}
            onChange={setDraft}
            clearLabel={messages.trips.clearDate}
          />
        </Sheet>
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
              onPress={() => (onFitDates ?? onSaveDates)({ start: fit.start, end: fit.end })}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: nativeSpacing.sm },
  flags: { ...nativeTextStyles.titleMd, flex: 1 },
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
