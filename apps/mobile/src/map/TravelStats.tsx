import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { getTravelStats, type CountryMark } from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';

/** 24×24 outline icons: a pin (countries), a globe (world), stacked layers (continents). */
const ICONS = {
  countries:
    'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',
  world:
    'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z',
  continents: 'M12 3 3 8l9 5 9-5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5',
} as const;

/**
 * The travel summary above the map as one thin row (2026-12-10, the owner: the three cards were
 * too tall and pushed the list away): an icon, a number and its name ("3 ülke", "%2 dünya",
 * "1/7 kıta"; 2026-12-10: a bare number was unclear).
 */
export function TravelStats({ marks }: { marks: readonly CountryMark[] }) {
  const { messages, locale } = useI18n();
  const { colors, status } = useTheme();
  const stats = useMemo(() => getTravelStats(marks), [marks]);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const percent = Math.min(100, stats.worldPercent);
  const items = [
    {
      key: 'countries' as const,
      label: messages.stats.countries,
      value: number.format(stats.countriesVisited),
      color: status.wishlist.mapStroke,
    },
    {
      key: 'world' as const,
      label: messages.stats.world,
      value: format(messages.stats.worldValue, { percent: number.format(percent) }),
      color: status.visited.mapStroke,
    },
    {
      key: 'continents' as const,
      label: messages.stats.continents,
      value: format(messages.stats.continentsValue, {
        count: number.format(stats.continentsVisited.length),
        total: number.format(stats.continentTotal),
      }),
      color: colors.textMuted,
    },
  ];

  return (
    <View style={styles.row} accessibilityLabel={messages.stats.label}>
      {items.map((item) => (
        <View
          key={item.key}
          style={[styles.item, { backgroundColor: colors.surface }]}
          accessible
          accessibilityLabel={`${item.label} ${item.value}`}
        >
          <Svg
            width={nativeTextStyles.titleMd.fontSize}
            height={nativeTextStyles.titleMd.fontSize}
            viewBox="0 0 24 24"
            fill="none"
            stroke={item.color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Path d={ICONS[item.key]} />
          </Svg>
          <Text style={[styles.value, { color: colors.accentText }]}>
            {item.value}{' '}
            <Text style={[styles.unit, { color: colors.textMuted }]}>
              {item.label.toLocaleLowerCase(locale)}
            </Text>
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: nativeSpacing.sm },
  item: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: nativeSpacing.xs + nativeSpacing.xs / 2,
    borderRadius: nativeRadii.md,
    paddingVertical: nativeSpacing.sm,
  },
  value: nativeTextStyles.titleMd,
  unit: nativeTextStyles.labelMd,
});
