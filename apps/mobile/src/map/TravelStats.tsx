import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getTravelStats, type CountryMark } from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';

/**
 * The three small cards above the map (SPEC.md §5.4, the owner's Stitch design for mobile):
 * countries with the split by status, share of the world with a bar, continents with a dot each.
 */
export function TravelStats({ marks }: { marks: readonly CountryMark[] }) {
  const { messages, locale } = useI18n();
  const { colors, status } = useTheme();
  const stats = useMemo(() => getTravelStats(marks), [marks]);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const percent = Math.min(100, stats.worldPercent);
  const visited = marks.filter((m) => m.status === 'visited').length;
  const lived = marks.filter((m) => m.status === 'lived').length;
  const continents = stats.continentsVisited.length;
  const card = [styles.card, { backgroundColor: colors.surface }];
  const label = [styles.label, { color: colors.textMuted }];
  const value = [styles.value, { color: colors.accentText }];

  return (
    <View style={styles.row} accessibilityLabel={messages.stats.label}>
      <View style={card}>
        <Text style={label}>{messages.stats.countries}</Text>
        <Text style={value}>{number.format(stats.countriesVisited)}</Text>
        <Text style={label} numberOfLines={2}>
          {messages.status.visited} {number.format(visited)} · {messages.status.lived}{' '}
          {number.format(lived)}
        </Text>
      </View>
      <View style={card}>
        <Text style={label}>{messages.stats.world}</Text>
        <Text style={value}>
          {format(messages.stats.worldValue, { percent: number.format(percent) })}
        </Text>
        <View style={[styles.bar, { backgroundColor: colors.surfaceMuted }]}>
          <View
            style={[
              styles.fillBar,
              {
                backgroundColor: status.visited.mapStroke,
                width: `${percent > 0 ? Math.max(percent, 2) : 0}%`,
              },
            ]}
          />
        </View>
      </View>
      <View style={card}>
        <Text style={label}>{messages.stats.continents}</Text>
        <Text style={value}>
          {format(messages.stats.continentsValue, {
            count: number.format(continents),
            total: number.format(stats.continentTotal),
          })}
        </Text>
        <View style={styles.dots}>
          {Array.from({ length: stats.continentTotal }, (_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                { backgroundColor: i < continents ? colors.accentText : colors.surfaceMuted },
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: nativeSpacing.sm },
  card: {
    flex: 1,
    borderRadius: nativeRadii.md,
    padding: nativeSpacing.sm + nativeSpacing.xs,
    gap: nativeSpacing.xs / 2,
  },
  label: nativeTextStyles.labelSm,
  value: nativeTextStyles.headlineSm,
  bar: {
    height: nativeSpacing.xs * 1.5,
    borderRadius: nativeRadii.full,
    overflow: 'hidden',
    marginTop: nativeSpacing.xs / 2,
  },
  fillBar: { height: '100%', borderRadius: nativeRadii.full },
  dots: { flexDirection: 'row', gap: nativeSpacing.xs, marginTop: nativeSpacing.xs },
  dot: { width: 6, height: nativeSpacing.xs * 1.5, borderRadius: nativeRadii.full },
});
