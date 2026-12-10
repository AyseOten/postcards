import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';

/** "HH:MM" with the phone's own time picker; "Temizle" empties it. */
export function TimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
}) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [h, m] = (value ?? '12:00').split(':').map(Number);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value ?? '—'}`}
          onPress={() => setOpen((v) => !v)}
          style={[styles.value, { backgroundColor: colors.background }]}
        >
          <Text style={[styles.body, { color: value ? colors.text : colors.textMuted }]}>
            {value ?? '—'}
          </Text>
        </Pressable>
        {value ? (
          <Pressable accessibilityRole="button" onPress={() => onChange(undefined)} hitSlop={8}>
            <Text style={[styles.label, { color: colors.accentText }]}>
              {messages.trips.clearDate}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {open ? (
        <DateTimePicker
          locale={locale}
          value={new Date(2000, 0, 1, h ?? 12, m ?? 0)}
          mode="time"
          is24Hour
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, date) => {
            if (Platform.OS !== 'ios') setOpen(false);
            if (event.type === 'set' && date)
              onChange(`${pad(date.getHours())}:${pad(date.getMinutes())}`);
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: nativeSpacing.xs, flex: 1 },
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
