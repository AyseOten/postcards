import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import {
  FIRST_VISIT_YEAR_MIN,
  flagEmoji,
  getPlaceName,
  getYearSummary,
  type CountryCode,
  type CountryMark,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';

/** Codes shown before "+N"; the rest are counted. */
const MAX_CODES = 7;

/**
 * "Bu yıl" under the map (the owner's Stitch design for mobile): countries first visited this
 * year. The year is the first-visit year, or the year the country was marked when none was
 * chosen; "Yıl seç" lists those countries with their years right here (2026-12-08).
 */
export function ThisYear({
  marks,
  onSetYear,
}: {
  marks: readonly CountryMark[];
  onSetYear: (code: CountryCode, year: number) => void;
}) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const [year] = useState(() => new Date().getFullYear());
  const summary = useMemo(() => getYearSummary(marks, year), [marks, year]);
  const shown = summary.firstVisits.slice(-MAX_CODES).reverse();
  const hidden = summary.firstVisits.length - shown.length;
  const withoutYear = summary.firstVisits.filter(
    (code) => !marks.find((m) => m.countryCode === code)?.firstVisitYear,
  );
  const [picking, setPicking] = useState(false);
  const years: number[] = [];
  for (let y = year; y >= FIRST_VISIT_YEAR_MIN; y -= 1) years.push(y);
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const chip = [styles.chip, { backgroundColor: colors.background }];

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
            {messages.year.title}
          </Text>
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {format(messages.year.subtitle, { year })}
          </Text>
        </View>
        <Text
          style={[
            styles.yearChip,
            { backgroundColor: colors.surfaceMuted, color: colors.accentText },
          ]}
        >
          {year}
        </Text>
      </View>

      {summary.firstVisits.length ? (
        <View style={styles.body}>
          <View>
            <Text style={[styles.value, { color: colors.accentText }]}>
              +{summary.firstVisits.length}
            </Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {messages.year.newCountries.toLocaleUpperCase(locale)}
            </Text>
          </View>
          <View style={styles.codes}>
            {/* A flag opens the country page, as on the web. */}
            {shown.map((code) => (
              <Link key={code} href={`/country/${code}`} asChild>
                <Pressable accessibilityRole="link" accessibilityLabel={name(code)} hitSlop={4}>
                  <Text style={[chip, styles.small, { color: colors.accentText }]}>
                    {flagEmoji(code) ?? code}
                  </Text>
                </Pressable>
              </Link>
            ))}
            {hidden > 0 ? (
              <Text
                style={[
                  chip,
                  styles.small,
                  { backgroundColor: colors.surfaceMuted, color: colors.textMuted },
                ]}
              >
                +{hidden}
              </Text>
            ) : null}
          </View>
        </View>
      ) : (
        <Text style={[styles.body2, { color: colors.textMuted }]}>{messages.year.none}</Text>
      )}

      {summary.byMarkedYear > 0 ? (
        <View style={[styles.footer, { borderColor: colors.border }]}>
          <Text style={[styles.small, styles.footerText, { color: colors.textMuted }]}>
            {format(messages.year.byMarkedYear, { count: summary.byMarkedYear })}
          </Text>
          {withoutYear.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: picking }}
              onPress={() => setPicking((v) => !v)}
              style={styles.pick}
            >
              <Text style={[styles.small, { color: colors.accentText }]}>
                {messages.year.pickYear} {picking ? '▴' : '▾'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {picking
        ? withoutYear.map((code) => (
            <View key={code} style={styles.pickRow}>
              <Text style={[styles.body2, { color: colors.text }]}>{name(code)}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                accessibilityLabel={`${name(code)} · ${messages.year.choose}`}
                contentContainerStyle={styles.years}
              >
                {years.map((y) => (
                  <Pressable
                    key={y}
                    accessibilityRole="button"
                    onPress={() => onSetYear(code, y)}
                    style={[styles.yearButton, { backgroundColor: colors.background }]}
                  >
                    <Text style={[styles.small, { color: colors.text }]}>{y}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: nativeRadii.xl,
    padding: nativeSpacing.md,
    gap: nativeSpacing.sm + nativeSpacing.xs,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', gap: nativeSpacing.sm },
  headText: { flex: 1, gap: nativeSpacing.xs / 2 },
  title: nativeTextStyles.titleMd,
  yearChip: {
    ...nativeTextStyles.labelSm,
    alignSelf: 'flex-start',
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
    paddingVertical: nativeSpacing.xs,
    overflow: 'hidden',
  },
  body: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.sm + nativeSpacing.xs },
  value: nativeTextStyles.headlineSm,
  codes: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: nativeSpacing.xs + nativeSpacing.xs / 2,
  },
  chip: {
    borderRadius: nativeRadii.base,
    paddingHorizontal: nativeSpacing.sm,
    paddingVertical: nativeSpacing.xs + nativeSpacing.xs / 2,
    overflow: 'hidden',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: nativeSpacing.xs,
  },
  footerText: { flex: 1 },
  pick: {
    minHeight: nativeMinTapSize,
    justifyContent: 'center',
    paddingHorizontal: nativeSpacing.sm,
  },
  pickRow: { gap: nativeSpacing.xs },
  years: { gap: nativeSpacing.xs },
  yearButton: {
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    justifyContent: 'center',
    borderRadius: nativeRadii.base,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
  },
  small: nativeTextStyles.labelSm,
  body2: nativeTextStyles.bodyMd,
});
