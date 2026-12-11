import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';

/**
 * A month and year (a memory's "Ne zaman"), with our own picker (2026-12-11: the phone's picker
 * jumped back to this month and could not be closed). Years with ‹ ›, then the twelve months and
 * "Ay yok"; a tap picks and closes. Months after this one cannot be picked.
 */
export function MonthField({
  label,
  value,
  shown,
  noMonth,
  onChange,
}: {
  label: string;
  /** "2024" or "2024-04" or undefined. */
  value: string | undefined;
  /** The value as text, from the form. */
  shown: string;
  /** "Ay yok": the year only. */
  noMonth: string;
  onChange: (value: string) => void;
}) {
  const { locale } = useI18n();
  const { colors } = useTheme();
  const now = new Date();
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(value ? Number(value.slice(0, 4)) : now.getFullYear());
  const months = Array.from({ length: 12 }, (_, m) =>
    new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2024, m, 15)),
    ),
  );
  const pick = (next: string) => {
    onChange(next);
    setOpen(false);
  };
  const future = (m: number) =>
    year > now.getFullYear() || (year === now.getFullYear() && m > now.getMonth());
  const chip = (on: boolean) => [
    styles.chip,
    { backgroundColor: on ? colors.primary : colors.background },
  ];

  return (
    <View style={styles.field}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${shown}`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        style={[
          styles.box,
          {
            backgroundColor: colors.background,
            borderColor: open ? colors.primary : 'transparent',
          },
        ]}
      >
        <Text style={[styles.small, { color: colors.textMuted }]}>{label}</Text>
        <Text style={[styles.body, { color: colors.text }]}>{shown}</Text>
      </Pressable>
      {open ? (
        <View style={styles.panel}>
          <View style={styles.years}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="‹"
              onPress={() => setYear((y) => y - 1)}
              style={styles.nav}
            >
              <Text style={[styles.title, { color: colors.accentText }]}>‹</Text>
            </Pressable>
            <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
              {year}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="›"
              disabled={year >= now.getFullYear()}
              onPress={() => setYear((y) => y + 1)}
              style={[styles.nav, { opacity: year >= now.getFullYear() ? 0.3 : 1 }]}
            >
              <Text style={[styles.title, { color: colors.accentText }]}>›</Text>
            </Pressable>
          </View>
          <View style={styles.grid}>
            {months.map((name, m) => {
              const code = `${year}-${String(m + 1).padStart(2, '0')}`;
              const on = value === code;
              return (
                <Pressable
                  key={code}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on, disabled: future(m) }}
                  disabled={future(m)}
                  onPress={() => pick(code)}
                  style={[...chip(on), { opacity: future(m) ? 0.3 : 1 }]}
                >
                  <Text style={[styles.label, { color: on ? colors.onPrimary : colors.text }]}>
                    {name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: value === String(year) }}
            onPress={() => pick(String(year))}
            style={[...chip(value === String(year)), styles.wide]}
          >
            <Text
              style={[
                styles.label,
                { color: value === String(year) ? colors.onPrimary : colors.text },
              ]}
            >
              {noMonth} · {year}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: nativeSpacing.xs },
  box: {
    minHeight: nativeMinTapSize + nativeSpacing.sm,
    justifyContent: 'center',
    borderRadius: nativeRadii.md,
    borderWidth: 1.5,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
    paddingVertical: nativeSpacing.xs,
  },
  panel: { gap: nativeSpacing.sm, paddingVertical: nativeSpacing.xs },
  years: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nav: {
    minWidth: nativeMinTapSize,
    minHeight: nativeMinTapSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.xs },
  chip: {
    width: '23%',
    flexGrow: 1,
    minHeight: nativeMinTapSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: nativeRadii.md,
  },
  wide: { width: '100%' },
  title: nativeTextStyles.titleMd,
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
  body: nativeTextStyles.bodyMd,
});
