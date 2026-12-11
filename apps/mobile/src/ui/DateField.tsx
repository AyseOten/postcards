import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { dayLabel, RangeCalendar } from './RangeCalendar';

/**
 * A date or a range with our own calendar, the same everywhere (2026-12-11: the phone's picker
 * jumped back to today's month, stayed open and showed no weekday). A box shows the day with its
 * weekday; a tap opens the calendar, and it closes when the day (or the last day) is picked.
 */
function Box({
  label,
  value,
  open,
  onPress,
}: {
  label: string;
  value: string | undefined;
  open: boolean;
  onPress: () => void;
}) {
  const { locale, messages } = useI18n();
  const { colors } = useTheme();
  const shown = value ? dayLabel(locale, value) : messages.trips.datesNone;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${shown}`}
      accessibilityState={{ expanded: open }}
      onPress={onPress}
      style={[
        styles.box,
        { backgroundColor: colors.background, borderColor: open ? colors.primary : 'transparent' },
      ]}
    >
      <Text style={[styles.small, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.body, { color: value ? colors.text : colors.textMuted }]}>{shown}</Text>
    </Pressable>
  );
}

/** One day: a tap on the calendar picks it and closes it. */
export function DateField({
  label,
  value,
  onChange,
  clearLabel,
}: {
  label: string;
  /** "YYYY-MM-DD" or undefined. */
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  /** Shown when the date can be emptied. */
  clearLabel?: string;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.field}>
      <View style={styles.row}>
        <Box label={label} value={value} open={open} onPress={() => setOpen((v) => !v)} />
        {value && clearLabel ? (
          <Pressable accessibilityRole="button" onPress={() => onChange(undefined)} hitSlop={8}>
            <Text style={[styles.label, { color: colors.accentText }]}>{clearLabel}</Text>
          </Pressable>
        ) : null}
      </View>
      {open ? (
        <RangeCalendar
          single
          start={value}
          end={undefined}
          onChange={({ start }) => {
            onChange(start);
            setOpen(false);
          }}
        />
      ) : null}
    </View>
  );
}

/**
 * A first and last day side by side ("Gidiş · Dönüş"): one calendar for both; the first tap
 * picks the start, the next the end, the days between are shown, and it closes.
 */
export function DateRangeField({
  startLabel,
  endLabel,
  start,
  end,
  onChange,
  clearLabel,
}: {
  startLabel: string;
  endLabel: string;
  start: string | undefined;
  end: string | undefined;
  onChange: (range: { start?: string; end?: string }) => void;
  clearLabel?: string;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.field}>
      <View style={styles.row}>
        <Box label={startLabel} value={start} open={open} onPress={() => setOpen((v) => !v)} />
        <Box label={endLabel} value={end} open={open} onPress={() => setOpen((v) => !v)} />
      </View>
      {open ? (
        <RangeCalendar
          start={start}
          end={end}
          onChange={(range) => {
            onChange(range);
            if (range.start && range.end) setOpen(false);
          }}
        />
      ) : null}
      {(start || end) && clearLabel ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => onChange({})}
          hitSlop={8}
          style={styles.clear}
        >
          <Text style={[styles.label, { color: colors.accentText }]}>{clearLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: nativeSpacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.sm },
  box: {
    flex: 1,
    minHeight: nativeMinTapSize + nativeSpacing.sm,
    justifyContent: 'center',
    borderRadius: nativeRadii.md,
    borderWidth: 1.5,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
    paddingVertical: nativeSpacing.xs,
  },
  clear: {
    alignSelf: 'flex-start',
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    justifyContent: 'center',
  },
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
  body: nativeTextStyles.bodyMd,
});
