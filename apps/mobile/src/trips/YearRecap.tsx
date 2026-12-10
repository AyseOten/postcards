import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  totalIn,
  flagEmoji,
  getPlaceName,
  tripCountries,
  yearRecap,
  type Trip,
} from '@postcards/core';
import { flightKm } from '@postcards/core/airports';
import { money } from '@postcards/app';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useMoney } from '../money';
import { useTheme } from '../theme';

/**
 * The end of a year in the past trips (Phase 3 spec §5.8), as on the web: trips, countries,
 * flights, km and days away, and privately the spending in the home currency; each flag opens
 * that year's trip there. Sharing the year as a picture comes with the share card step.
 */
export function YearRecap({ year, trips, today }: { year: number; trips: Trip[]; today: string }) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const { home, rates } = useMoney();
  const t = messages.trips;
  const recap = yearRecap(trips, year, today);
  const km = trips
    .flatMap((x) => x.flights)
    .reduce((sum, f) => sum + (flightKm(f.from, f.to) ?? 0), 0);
  const spent = totalIn(
    trips.flatMap((x) => x.expenses),
    home,
    rates,
  ).total;
  const number = (n: number) => n.toLocaleString(locale);
  const stats: [string, string][] = [
    [number(recap.trips), t.summaryTrips],
    [number(recap.countries.length), t.summaryCountries],
    ...(recap.flights ? ([[number(recap.flights), t.summaryFlights]] as [string, string][]) : []),
    ...(km ? ([[number(Math.round(km)), t.summaryKm]] as [string, string][]) : []),
    [number(recap.days), t.summaryDays],
  ];
  const title = format(t.recapTitle, { year });

  return (
    <View
      style={[styles.recap, { backgroundColor: colors.surfaceMuted }]}
      accessibilityLabel={title}
    >
      <Text style={[styles.title, { color: colors.accentText }]}>{title}</Text>
      <View style={styles.stats}>
        {stats.map(([value, label]) => (
          <View key={label} style={styles.stat} accessible accessibilityLabel={`${label} ${value}`}>
            <Text style={[styles.value, { color: colors.accentText }]}>{value}</Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>{label}</Text>
          </View>
        ))}
        {spent > 0 ? (
          <View style={styles.stat}>
            <Text style={[styles.value, { color: colors.accentText }]}>
              {money(locale, spent, home)}
            </Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {t.recapSpending} ({t.recapPrivate})
            </Text>
          </View>
        ) : null}
      </View>
      {recap.countries.length ? (
        <View style={styles.flags} accessibilityLabel={t.recapCountries}>
          {recap.countries.map((code) => {
            const trip = trips.find((x) => tripCountries(x).includes(code));
            const label = getPlaceName(code)?.[locale] ?? code;
            const flag = <Text style={styles.flag}>{flagEmoji(code) ?? code}</Text>;
            return trip ? (
              <Link key={code} href={`/trip/${trip.id}`} asChild>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={format(t.recapOpenTrip, { country: label, trip: trip.title })}
                  style={styles.flagTap}
                >
                  {flag}
                </Pressable>
              </Link>
            ) : (
              <View key={code} style={styles.flagTap} accessibilityLabel={label}>
                {flag}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  recap: { borderRadius: nativeRadii.xl, padding: nativeSpacing.md, gap: nativeSpacing.sm },
  title: nativeTextStyles.titleMd,
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.md },
  stat: { minWidth: '25%', gap: nativeSpacing.xs / 2 },
  value: nativeTextStyles.titleMd,
  small: nativeTextStyles.labelSm,
  flags: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.xs },
  flagTap: {
    minWidth: nativeMinTapSize - nativeSpacing.sm,
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flag: { fontSize: nativeTextStyles.titleMd.fontSize },
});
