import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, router, Stack, useLocalSearchParams } from 'expo-router';
import { useMarks } from '@postcards/app';
import {
  getMarkable,
  getPlaceName,
  stampAlbum,
  tripCountries,
  type CountryCode,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { Screen } from '../../src/Screen';
import { useI18n } from '../../src/i18n';
import { Stamp } from '../../src/passport/Stamp';
import { stores } from '../../src/repositories';
import { useTheme } from '../../src/theme';

/**
 * A stamp's own page (the owner's Stitch "pul detayı"; logic 1:1 with the web's StampDetail): the
 * stamp large with ‹ › to the album's other stamps, its status, the first-visit year and how many
 * trips and memories it has. A locked stamp ("İstiyorum") says how it opens.
 */
export default function StampDetailScreen() {
  const { code: raw } = useLocalSearchParams<{ code: string }>();
  const code = (raw ?? '').toUpperCase() as CountryCode;
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { marks } = useMarks(stores.marks);
  const [counts, setCounts] = useState<{ trips: number; memories: number }>();

  useEffect(() => {
    let active = true;
    void Promise.all([stores.trips.list(), stores.postcards.list()]).then(([trips, memories]) => {
      if (!active) return;
      setCounts({
        trips: trips.filter((t) => tripCountries(t).includes(code)).length,
        memories: memories.filter((m) => m.countryCode === code).length,
      });
    });
    return () => {
      active = false;
    };
  }, [code]);

  const album = useMemo(() => stampAlbum(marks), [marks]);
  const index = album.findIndex((s) => s.countryCode === code);
  const mark = marks.find((m) => m.countryCode === code);
  const locked = !mark || mark.status === 'wishlist';
  const name = (c: CountryCode) => getPlaceName(c)?.[locale] ?? c;
  const go = (step: number) => {
    if (album.length < 2 || index < 0) return;
    const next = album[(index + step + album.length) % album.length];
    if (next) router.setParams({ code: next.countryCode });
  };
  const continent = getMarkable(code)?.continent;
  const statusText = locked
    ? messages.stampDetail.locked
    : [
        mark?.status === 'lived' ? messages.status.lived : messages.status.visited,
        mark?.firstVisitYear,
      ]
        .filter(Boolean)
        .join(' · ');
  const canMove = album.length > 1 && index >= 0;

  const arrow = (label: string, glyph: string, step: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !canMove }}
      disabled={!canMove}
      onPress={() => go(step)}
      style={[styles.arrow, { backgroundColor: colors.surface, opacity: canMove ? 1 : 0.4 }]}
    >
      <Text style={[styles.arrowText, { color: colors.accentText }]}>{glyph}</Text>
    </Pressable>
  );

  return (
    <Screen>
      <Stack.Screen
        options={{
          title:
            index >= 0
              ? format(messages.stampDetail.counter, { index: index + 1, total: album.length })
              : '',
        }}
      />
      <View style={styles.stage}>
        {arrow(messages.stampDetail.previous, '‹', -1)}
        <Stamp
          code={code}
          name={name(code)}
          {...(mark?.firstVisitYear ? { year: mark.firstVisitYear } : {})}
          lived={mark?.status === 'lived'}
          state={locked ? 'unvisited' : 'visited'}
          size={176}
        />
        {arrow(messages.stampDetail.next, '›', 1)}
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text
          style={[
            styles.status,
            {
              color: locked ? colors.textMuted : theme.status.visited.chipText,
              backgroundColor: locked ? colors.surfaceMuted : theme.status.visited.chipBackground,
            },
          ]}
        >
          {locked ? '🔒 ' : '✓ '}
          {statusText}
        </Text>
        <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
          {name(code)}
        </Text>
        {continent ? (
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {messages.continents[continent]}
          </Text>
        ) : null}
        {locked ? (
          <Text style={[styles.body, { color: colors.textMuted }]}>
            {messages.stampDetail.lockedNote}
          </Text>
        ) : null}
        <View style={styles.facts}>
          {(
            [
              [messages.stampDetail.firstYear, mark?.firstVisitYear ?? '–'],
              [messages.stampDetail.trips, counts?.trips ?? '–'],
              [messages.stampDetail.memories, counts?.memories ?? '–'],
            ] as const
          ).map(([label, value]) => (
            <View
              key={label}
              style={[styles.fact, { backgroundColor: colors.background }]}
              accessible
              accessibilityLabel={`${label}: ${value}`}
            >
              <Text style={[styles.factValue, { color: colors.accentText }]}>{value}</Text>
              <Text style={[styles.small, { color: colors.textMuted }]}>{label}</Text>
            </View>
          ))}
        </View>
        <Link href={`/country/${code}`} asChild>
          <Pressable
            accessibilityRole="link"
            style={StyleSheet.flatten([styles.countryLink, { backgroundColor: colors.primary }])}
          >
            <Text style={[styles.countryLinkText, { color: colors.onPrimary }]}>
              {messages.stampDetail.countryPage}
            </Text>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: nativeSpacing.md,
    paddingVertical: nativeSpacing.md,
  },
  arrow: {
    width: nativeMinTapSize,
    height: nativeMinTapSize,
    borderRadius: nativeRadii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: { ...nativeTextStyles.headlineSm, lineHeight: undefined },
  card: { borderRadius: nativeRadii.xl, padding: nativeSpacing.md, gap: nativeSpacing.sm },
  status: {
    ...nativeTextStyles.labelSm,
    alignSelf: 'flex-start',
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  title: nativeTextStyles.headlineSm,
  facts: { flexDirection: 'row', gap: nativeSpacing.sm },
  fact: {
    flex: 1,
    borderRadius: nativeRadii.md,
    padding: nativeSpacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  factValue: nativeTextStyles.titleMd,
  countryLink: {
    minHeight: nativeMinTapSize,
    borderRadius: nativeRadii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: nativeSpacing.xs,
  },
  countryLinkText: nativeTextStyles.labelMd,
  body: nativeTextStyles.bodyMd,
  small: { ...nativeTextStyles.labelSm, textAlign: 'center' },
});

/** A crash on this screen shows the friendly crash page instead of a red screen. */
export { CrashScreen as ErrorBoundary } from '../../src/CrashScreen';
