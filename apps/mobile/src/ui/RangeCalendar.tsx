import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';

const pad = (n: number) => String(n).padStart(2, '0');
const dayOf = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** "Paz 22 Ara 2026": a day with its weekday, in the app's language (2026-12-11). */
export function dayLabel(locale: string, day: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));
}

/**
 * One calendar for a trip's dates (2026-12-10, the owner: pick the start, then the end, with the
 * days between shown; the phone's picker opened again on today for the end, and in English).
 * The first tap sets the start, the next one the end; a tap before the start moves the start.
 * Month and weekday names come from the app's language.
 */
export function RangeCalendar({
  start,
  end,
  onChange,
  single = false,
}: {
  start: string | undefined;
  end: string | undefined;
  onChange: (range: { start?: string; end?: string }) => void;
  /** One day only: every tap picks it. */
  single?: boolean;
}) {
  const { locale, messages } = useI18n();
  const { colors } = useTheme();
  const first = start ?? end;
  const today = new Date();
  const [month, setMonth] = useState(() =>
    first
      ? { y: Number(first.slice(0, 4)), m: Number(first.slice(5, 7)) - 1 }
      : { y: today.getFullYear(), m: today.getMonth() },
  );
  const title = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(month.y, month.m, 1)));
  // Monday first; 2024-01-01 was a Monday.
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(locale, { weekday: 'narrow', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2024, 0, 1 + i)),
    ),
  );
  const daysInMonth = new Date(Date.UTC(month.y, month.m + 1, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(month.y, month.m, 1)).getUTCDay() + 6) % 7;
  const cells: (number | undefined)[] = [
    ...Array.from({ length: lead }, () => undefined),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const fullDate = (day: string) =>
    new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${day}T00:00:00Z`));
  const move = (by: number) =>
    setMonth(({ y, m }) => {
      const next = m + by;
      return { y: y + Math.floor(next / 12), m: ((next % 12) + 12) % 12 };
    });
  const tap = (day: string) => {
    if (single || !start || (start && end)) onChange({ start: day });
    else if (day < start) onChange({ start: day });
    else onChange({ start, end: day });
  };

  return (
    <View style={styles.calendar}>
      <View style={styles.head}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="‹"
          onPress={() => move(-1)}
          hitSlop={8}
          style={styles.nav}
        >
          <Text style={[styles.title, { color: colors.accentText }]}>‹</Text>
        </Pressable>
        <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
          {title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="›"
          onPress={() => move(1)}
          hitSlop={8}
          style={styles.nav}
        >
          <Text style={[styles.title, { color: colors.accentText }]}>›</Text>
        </Pressable>
      </View>
      {single ? null : (
        <Text style={[styles.hint, { color: colors.textMuted }]} accessibilityLiveRegion="polite">
          {start && !end ? messages.trips.pickEnd : messages.trips.pickStart}
        </Text>
      )}
      <View style={styles.week}>
        {weekdays.map((w, i) => (
          <Text key={i} style={[styles.cellText, styles.cell, { color: colors.textMuted }]}>
            {w}
          </Text>
        ))}
      </View>
      <View style={styles.week}>
        {cells.map((d, i) => {
          if (d === undefined) return <View key={`e${i}`} style={styles.cell} />;
          const day = dayOf(month.y, month.m, d);
          const edge = day === start || day === end;
          const between = start && end && day > start && day < end;
          return (
            <Pressable
              key={day}
              accessibilityRole="button"
              accessibilityLabel={fullDate(day)}
              accessibilityState={{ selected: Boolean(edge || between) }}
              onPress={() => tap(day)}
              style={[
                styles.cell,
                between ? { backgroundColor: colors.surfaceMuted } : null,
                edge ? { backgroundColor: colors.primary, borderRadius: nativeRadii.full } : null,
              ]}
            >
              <Text style={[styles.cellText, { color: edge ? colors.onPrimary : colors.text }]}>
                {d}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  calendar: { gap: nativeSpacing.xs },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nav: {
    minWidth: nativeMinTapSize,
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: nativeTextStyles.titleMd,
  week: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: `${100 / 7}%`,
    minHeight: nativeMinTapSize - nativeSpacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: { ...nativeTextStyles.bodyMd, textAlign: 'center' },
  hint: { ...nativeTextStyles.labelSm, textAlign: 'center' },
});
