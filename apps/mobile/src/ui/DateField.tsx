import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { formatDateRange } from '@postcards/app';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';

/** "YYYY-MM-DD" of a picked Date, in the phone's own calendar day. */
function day(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * A date with the phone's own picker (@react-native-community/datetimepicker): a button with the
 * chosen day that opens the picker; "Temizle" empties an optional date.
 */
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
  const { locale, messages } = useI18n();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const shown = value ? formatDateRange(locale, value) : messages.trips.datesNone;
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${shown}`}
          onPress={() => setOpen((v) => !v)}
          style={[styles.value, { backgroundColor: colors.background }]}
        >
          <Text style={[styles.body, { color: value ? colors.text : colors.textMuted }]}>
            {shown}
          </Text>
        </Pressable>
        {value && clearLabel ? (
          <Pressable accessibilityRole="button" onPress={() => onChange(undefined)} hitSlop={8}>
            <Text style={[styles.label, { color: colors.accentText }]}>{clearLabel}</Text>
          </Pressable>
        ) : null}
      </View>
      {open ? (
        <DateTimePicker
          locale={locale}
          value={value ? new Date(`${value}T12:00:00`) : new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(event, date) => {
            if (Platform.OS !== 'ios') setOpen(false);
            if (event.type === 'set' && date) onChange(day(date));
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: nativeSpacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.sm },
  value: {
    flex: 1,
    minHeight: nativeMinTapSize,
    justifyContent: 'center',
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  label: nativeTextStyles.labelMd,
  body: nativeTextStyles.bodyMd,
});
