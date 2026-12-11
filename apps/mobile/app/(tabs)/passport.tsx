import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { useMarks, useRatings } from '@postcards/app';
import {
  CONTINENTS,
  favouriteCountries,
  flagEmoji,
  getCollections,
  getMarkable,
  getPlaceName,
  getStamps,
  getTravelStats,
  type Collection,
  type Continent,
  type CountryCode,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import {
  nativeMinTapSize,
  nativeRadii,
  nativeSpacing,
  nativeTextStyles,
  nativeWeight,
} from '@postcards/tokens';
import { Screen } from '../../src/Screen';
import { useI18n } from '../../src/i18n';
import { Stamp } from '../../src/passport/Stamp';
import { stores } from '../../src/repositories';
import { useTheme } from '../../src/theme';
import { Button } from '../../src/ui/Button';

/** Stamps shown before "Tüm damgaları göster" (two rows of three on a phone). */
const STAMPS_PREVIEW = 6;
/** Collections shown before "Tüm koleksiyonlar": the latest done and the two closest, as on the web. */
const COLLECTIONS_PREVIEW = 2;

/**
 * The Pasaport tab (the owner's Stitch phone passport; logic 1:1 with the web's PassportView):
 * the cover with the traveller title and the numbers, "Sayılarla", the stamp album (earned and
 * locked, by continent), the collections and the favourites. Everything comes from marks and
 * ratings; a stamp opens its detail.
 */
export default function PassportTab() {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { marks, byCode, loaded } = useMarks(stores.marks);
  const { ratings } = useRatings(stores.ratings);
  const [continent, setContinent] = useState<Continent | 'all'>('all');
  const [album, setAlbum] = useState<'earned' | 'locked'>('earned');
  const [allStamps, setAllStamps] = useState(false);
  const [allCollections, setAllCollections] = useState(false);

  const stats = useMemo(() => getTravelStats(marks), [marks]);
  const collections = useMemo(() => getCollections(marks), [marks]);
  const stamps = useMemo(() => [...getStamps(marks)].reverse(), [marks]);
  const favourites = useMemo(() => favouriteCountries(ratings, marks), [ratings, marks]);
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const number = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 0 });
  const continentOf = (code: CountryCode) => getMarkable(code)?.continent;

  const counts = new Map<Continent, number>();
  for (const stamp of stamps) {
    const c = continentOf(stamp.countryCode);
    if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  const shown =
    continent === 'all' ? stamps : stamps.filter((s) => continentOf(s.countryCode) === continent);
  const locked = [...marks]
    .filter((m) => m.status === 'wishlist')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const collectionName = (c: Collection) =>
    c.kind === 'region'
      ? messages.regions[c.id as keyof typeof messages.regions]
      : messages.collections[c.id as keyof typeof messages.collections];
  const ordered = [...collections].sort((a, b) => Number(b.completed) - Number(a.completed));
  const latestDone = collections
    .filter((c) => c.completed)
    .sort(
      (a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '') || b.target - a.target,
    )[0];
  const nearest = collections
    .filter((c) => !c.completed)
    .sort((a, b) => b.progress - a.progress)
    .slice(0, COLLECTIONS_PREVIEW);
  const shownCollections = allCollections
    ? ordered
    : [...(latestDone ? [latestDone] : []), ...nearest];
  const missingContinents = CONTINENTS.filter((c) => !stats.continentsVisited.includes(c));
  const monthYear = (iso: string) =>
    new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(iso));

  const tiles = [
    stats.mostVisitedContinent && {
      label: messages.passport.mostContinent,
      value: messages.continents[stats.mostVisitedContinent],
    },
    stats.latestCountry && {
      label: messages.passport.latest,
      value: `${flagEmoji(stats.latestCountry) ?? ''} ${name(stats.latestCountry)}`.trim(),
    },
    { label: messages.passport.livedCount, value: number(stats.livedCount) },
    { label: messages.passport.wishlistCount, value: number(stats.wishlistCount) },
  ].filter(Boolean) as { label: string; value: string }[];

  const card = [styles.card, { backgroundColor: colors.surface }];
  const heading = [styles.heading, { color: colors.accentText }];

  return (
    <Screen>
      {/* 1. Cover */}
      <View style={[styles.cover, { backgroundColor: colors.primary }]}>
        <Text style={[styles.coverTitle, { color: colors.onPrimary }]} accessibilityRole="header">
          {messages.passport.title.toLocaleUpperCase(locale)}
        </Text>
        <Text
          style={[styles.titleStamp, { color: colors.onPrimary, borderColor: colors.onPrimary }]}
        >
          {messages.titles[stats.title].toLocaleUpperCase(locale)}
        </Text>
        <View style={styles.coverNumbers}>
          {(
            [
              [number(stats.countriesVisited), messages.stats.countries],
              [
                format(messages.stats.worldValue, {
                  percent: number(Math.min(100, stats.worldPercent)),
                }),
                messages.stats.world,
              ],
              [
                format(messages.stats.continentsValue, {
                  count: stats.continentsVisited.length,
                  total: stats.continentTotal,
                }),
                messages.stats.continents,
              ],
            ] as const
          ).map(([value, label]) => (
            <View
              key={label}
              style={styles.coverNumber}
              accessible
              accessibilityLabel={`${label} ${value}`}
            >
              <Text style={[styles.coverValue, { color: colors.onPrimary }]}>{value}</Text>
              <Text style={[styles.coverLabel, { color: colors.onPrimary }]}>
                {label.toLocaleUpperCase(locale)}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* 2. Numbers */}
      <View style={card}>
        <Text style={heading} accessibilityRole="header">
          {messages.passport.numbers}
        </Text>
        <View style={styles.tiles}>
          {tiles.map((tile) => (
            <View key={tile.label} style={[styles.tile, { backgroundColor: colors.background }]}>
              <Text style={[styles.tileValue, { color: colors.accentText }]} numberOfLines={1}>
                {tile.value}
              </Text>
              <Text style={[styles.small, { color: colors.textMuted }]}>{tile.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* 3. Stamps */}
      <View style={card}>
        <Text style={heading} accessibilityRole="header">
          {format(messages.passport.stampsCount, { count: stamps.length })}
        </Text>
        <View
          style={styles.tabs}
          accessibilityRole="tablist"
          accessibilityLabel={messages.passport.albumTabs}
        >
          {(
            [
              ['earned', messages.passport.earned, stamps.length],
              ['locked', messages.passport.locked, locked.length],
            ] as const
          ).map(([key, label, count]) => (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: album === key }}
              onPress={() => setAlbum(key)}
              style={[
                styles.tab,
                { borderBottomColor: album === key ? colors.accentText : 'transparent' },
              ]}
            >
              <Text
                style={[
                  styles.label,
                  { color: album === key ? colors.accentText : colors.textMuted },
                ]}
              >
                {label} {count}
              </Text>
            </Pressable>
          ))}
        </View>

        {album === 'locked' ? (
          locked.length ? (
            <>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {format(messages.passport.lockedHint, { count: locked.length })}
              </Text>
              <View style={styles.grid}>
                {locked.map((mark) => (
                  <Link key={mark.countryCode} href={`/passport/${mark.countryCode}`} asChild>
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={`${name(mark.countryCode)}, ${messages.stampDetail.locked}`}
                    >
                      <Stamp
                        code={mark.countryCode}
                        name={name(mark.countryCode)}
                        state="unvisited"
                      />
                    </Pressable>
                  </Link>
                ))}
              </View>
            </>
          ) : (
            <Text style={[styles.body, { color: colors.textMuted }]}>
              {messages.passport.lockedEmpty}
            </Text>
          )
        ) : stamps.length ? (
          <>
            <View style={styles.chips} accessibilityLabel={messages.passport.filter}>
              {(['all', ...CONTINENTS.filter((c) => counts.has(c))] as const).map((c) => {
                const on = continent === c;
                return (
                  <Pressable
                    key={c}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => setContinent(c)}
                    style={[
                      styles.chip,
                      { backgroundColor: on ? colors.primary : colors.background },
                    ]}
                  >
                    <Text style={[styles.small, { color: on ? colors.onPrimary : colors.text }]}>
                      {c === 'all' ? messages.passport.all : messages.continents[c]}{' '}
                      {c === 'all' ? stamps.length : counts.get(c)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.grid}>
              {(allStamps ? shown : shown.slice(0, STAMPS_PREVIEW)).map((stamp) => {
                const mark = byCode.get(stamp.countryCode);
                return (
                  <Link key={stamp.countryCode} href={`/passport/${stamp.countryCode}`} asChild>
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={[
                        name(stamp.countryCode),
                        mark?.status === 'lived' ? messages.status.lived : messages.status.visited,
                        mark?.firstVisitYear,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    >
                      <Stamp
                        code={stamp.countryCode}
                        name={name(stamp.countryCode)}
                        {...(mark?.firstVisitYear ? { year: mark.firstVisitYear } : {})}
                        lived={mark?.status === 'lived'}
                      />
                    </Pressable>
                  </Link>
                );
              })}
            </View>
            {shown.length > STAMPS_PREVIEW ? (
              <Button
                label={
                  allStamps
                    ? messages.passport.showLess
                    : format(messages.passport.showAll, { count: shown.length })
                }
                kind="text"
                onPress={() => setAllStamps((v) => !v)}
              />
            ) : null}
          </>
        ) : loaded ? (
          <View style={styles.empty}>
            <Text style={[styles.body, { color: colors.textMuted }]}>
              {messages.passport.emptyStamps}
            </Text>
            <Link href="/" asChild>
              <Pressable accessibilityRole="link">
                <Text style={[styles.label, { color: colors.accentText }]}>
                  {messages.passport.toMap} ›
                </Text>
              </Pressable>
            </Link>
          </View>
        ) : null}
      </View>

      {/* 4. Collections */}
      <View style={card}>
        <Text style={heading} accessibilityRole="header">
          {messages.passport.collections}
        </Text>
        {shownCollections.map((c) => (
          <View
            key={c.id}
            style={[
              styles.collection,
              {
                backgroundColor: c.completed
                  ? theme.status.visited.chipBackground
                  : colors.background,
              },
            ]}
          >
            <View style={styles.row}>
              <Text style={[styles.label, styles.grow, { color: colors.text }]}>
                {c.completed ? '✓ ' : ''}
                {collectionName(c)}
              </Text>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {format(messages.passport.progress, { current: c.current, total: c.target })}
              </Text>
            </View>
            <View style={[styles.bar, { backgroundColor: colors.surfaceMuted }]}>
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${Math.round(c.progress * 100)}%`,
                    backgroundColor: c.completed ? theme.status.visited.mapStroke : colors.primary,
                  },
                ]}
              />
            </View>
            {c.completed && c.completedAt ? (
              <Text style={[styles.small, { color: theme.status.visited.chipText }]}>
                {format(messages.passport.completedOn, { date: monthYear(c.completedAt) })}
              </Text>
            ) : null}
            {c.id === 'all-continents' && !c.completed && missingContinents.length ? (
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {format(messages.passport.missingContinents, {
                  continents: missingContinents.map((m) => messages.continents[m]).join(' · '),
                })}
              </Text>
            ) : null}
          </View>
        ))}
        {allCollections || collections.length > shownCollections.length ? (
          <Button
            label={
              allCollections
                ? messages.passport.showLess
                : format(messages.passport.allCollections, { count: collections.length })
            }
            kind="text"
            onPress={() => setAllCollections((v) => !v)}
          />
        ) : null}
      </View>

      {/* 5. Favourites */}
      {favourites.length ? (
        <View style={card}>
          <Text style={heading} accessibilityRole="header">
            {messages.favourites.title}
          </Text>
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {messages.favourites.hint}
          </Text>
          {favourites.map((f) => (
            <View
              key={`${f.countryCode}-${f.category}`}
              style={[styles.favourite, { backgroundColor: colors.background }]}
            >
              <Text style={[styles.label, styles.grow, { color: colors.text }]}>
                {messages.ratings.categories[f.category]} · {flagEmoji(f.countryCode)}{' '}
                {name(f.countryCode)}
              </Text>
              <Text style={[styles.small, { color: colors.accentText }]}>
                {format(messages.favourites.score, { score: f.score })}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cover: {
    borderRadius: nativeRadii.xl,
    padding: nativeSpacing.lg,
    alignItems: 'center',
    gap: nativeSpacing.sm,
  },
  coverTitle: { ...nativeTextStyles.labelMd, letterSpacing: 2 },
  titleStamp: {
    ...nativeTextStyles.labelMd,
    ...nativeWeight('700'),
    letterSpacing: 1,
    borderWidth: 1,
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.md,
    paddingVertical: nativeSpacing.xs,
    transform: [{ rotate: '-3deg' }],
  },
  coverNumbers: { flexDirection: 'row', gap: nativeSpacing.lg },
  coverNumber: { alignItems: 'center' },
  coverValue: { ...nativeTextStyles.headlineSm, ...nativeWeight('700') },
  coverLabel: { ...nativeTextStyles.labelSm, opacity: 0.85 },
  card: { borderRadius: nativeRadii.xl, padding: nativeSpacing.md, gap: nativeSpacing.sm },
  heading: nativeTextStyles.titleMd,
  row: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.sm },
  grow: { flex: 1 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.sm },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    borderRadius: nativeRadii.md,
    padding: nativeSpacing.sm + nativeSpacing.xs,
    gap: 2,
  },
  tileValue: nativeTextStyles.titleMd,
  tabs: { flexDirection: 'row', gap: nativeSpacing.md },
  tab: { minHeight: nativeMinTapSize, justifyContent: 'center', borderBottomWidth: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.xs },
  chip: {
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    justifyContent: 'center',
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.sm },
  empty: { gap: nativeSpacing.sm },
  collection: {
    borderRadius: nativeRadii.md,
    padding: nativeSpacing.sm + nativeSpacing.xs,
    gap: nativeSpacing.xs,
  },
  bar: { height: 6, borderRadius: nativeRadii.full, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: nativeRadii.full },
  favourite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    borderRadius: nativeRadii.md,
    padding: nativeSpacing.sm + nativeSpacing.xs,
  },
  body: nativeTextStyles.bodyMd,
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
});
