import { useMemo, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link } from 'expo-router';
import { useLists, useMarks, useRatings } from '@postcards/app';
import {
  CONTINENTS,
  flagEmoji,
  getPlaceName,
  isEmptyRating,
  isSchengen,
  listMarkable,
  searchMarkable,
  type Continent,
  type CountryCode,
  type MarkStatus,
} from '@postcards/core';
import { cardPhoto, getCountryFacts } from '@postcards/core/facts';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { StatusIcon } from '../../src/StatusIcon';
import { useI18n } from '../../src/i18n';
import { photoSource } from '../../src/photos';
import { stores } from '../../src/repositories';
import { useTheme } from '../../src/theme';
import { showMenu } from '../../src/ui/ActionMenu';

interface MyCountry {
  code: CountryCode;
  lists: number;
  items: number;
  rated: boolean;
  updatedAt: string;
}

/**
 * The Keşfet tab (the owner's Stitch phone design; logic 1:1 with the web's ExploreView): every
 * country A–Z with its photo, filtered by search and continent, "Listelerim" (countries with a
 * list or ratings, newest first), and each country's status, chosen from a menu as on the map.
 * A virtualised list: about two hundred rows with photos.
 */
export default function ExploreTab() {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const [query, setQuery] = useState('');
  const [continent, setContinent] = useState<Continent>();
  const { lists } = useLists(stores.lists);
  const { ratings } = useRatings(stores.ratings);
  const { byCode, setStatus, remove } = useMarks(stores.marks);
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const searching = query.trim().length > 0;

  const countries = useMemo(() => {
    const found = searching
      ? searchMarkable(query)
      : [...listMarkable()].sort((a, b) =>
          (getPlaceName(a.code)?.[locale] ?? a.code).localeCompare(
            getPlaceName(b.code)?.[locale] ?? b.code,
            locale,
          ),
        );
    return continent ? found.filter((c) => c.continent === continent) : found;
  }, [query, searching, continent, locale]);

  const mine = useMemo(() => {
    const map = new Map<CountryCode, MyCountry>();
    const entry = (code: CountryCode) => {
      const existing = map.get(code);
      if (existing) return existing;
      const created = { code, lists: 0, items: 0, rated: false, updatedAt: '' };
      map.set(code, created);
      return created;
    };
    for (const list of lists) {
      if (list.items.length === 0 && list.kind !== 'route') continue;
      const e = entry(list.countryCode);
      e.lists += 1;
      e.items += list.items.length;
      if (list.updatedAt > e.updatedAt) e.updatedAt = list.updatedAt;
    }
    for (const rating of ratings) {
      if (isEmptyRating(rating)) continue;
      const e = entry(rating.countryCode);
      e.rated = true;
      if (rating.updatedAt > e.updatedAt) e.updatedAt = rating.updatedAt;
    }
    return [...map.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [lists, ratings]);

  function chooseStatus(code: CountryCode) {
    const current = byCode.get(code)?.status;
    const label = (status: MarkStatus) =>
      `${current === status ? '✓ ' : ''}${messages.status[status]}`;
    showMenu(format(messages.explore.markCountry, { country: name(code) }), undefined, [
      ...(['visited', 'lived', 'wishlist'] as const).map((status) => ({
        text: label(status),
        // Choosing the current status removes it, as on the map and the web.
        onPress: () => void (current === status ? remove(code) : setStatus(code, status)),
      })),
      { text: messages.trips.cancel, style: 'cancel' as const },
    ]);
  }

  const header = (
    <View style={styles.header}>
      <Text style={[styles.body, { color: colors.textMuted }]}>{messages.explore.intro}</Text>
      <View style={[styles.search, { backgroundColor: colors.surface }]}>
        <Text style={{ color: colors.textMuted }}>⌕</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={messages.explore.searchPlaceholder}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={messages.explore.search}
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={[styles.input, { color: colors.text }]}
        />
      </View>
      <View style={styles.chips} accessibilityLabel={messages.explore.continents}>
        {[undefined, ...CONTINENTS].map((option) => {
          const on = continent === option;
          return (
            <Pressable
              key={option ?? 'all'}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setContinent(option && continent !== option ? option : undefined)}
              style={[styles.chip, { backgroundColor: on ? colors.primary : colors.surface }]}
            >
              <Text style={[styles.small, { color: on ? colors.onPrimary : colors.text }]}>
                {option ? messages.continents[option] : messages.explore.allContinents}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {!searching && mine.length ? (
        <View style={styles.section}>
          <Text style={[styles.heading, { color: colors.accentText }]} accessibilityRole="header">
            {messages.explore.mine}
          </Text>
          {mine.map((country) => (
            <Link key={country.code} href={`/country/${country.code}`} asChild>
              <Pressable
                accessibilityRole="link"
                style={StyleSheet.flatten([styles.mine, { backgroundColor: colors.surface }])}
              >
                <Text style={styles.flag}>{flagEmoji(country.code)}</Text>
                <View style={styles.grow}>
                  <Text style={[styles.label, { color: colors.text }]}>{name(country.code)}</Text>
                  <Text style={[styles.small, { color: colors.textMuted }]}>
                    {[
                      country.lists > 0 && format(messages.explore.lists, { count: country.lists }),
                      country.items > 0 && format(messages.explore.items, { count: country.items }),
                      country.rated && messages.explore.rated,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
                <Text style={[styles.label, { color: colors.textMuted }]}>›</Text>
              </Pressable>
            </Link>
          ))}
        </View>
      ) : null}

      <View style={styles.headRow}>
        <Text style={[styles.heading, { color: colors.accentText }]} accessibilityRole="header">
          {searching ? messages.explore.results : messages.explore.all}
        </Text>
        <Text style={[styles.small, { color: colors.textMuted }]}>
          {format(messages.explore.count, { count: countries.length })}
        </Text>
      </View>
    </View>
  );

  return (
    <FlatList
      data={countries}
      keyExtractor={(c) => c.code}
      // The rows show each country's status: redraw them when a mark changes.
      extraData={byCode}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <Text style={[styles.body, { color: colors.textMuted }]}>{messages.explore.noResults}</Text>
      }
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      initialNumToRender={12}
      renderItem={({ item: country }) => {
        const photo = getCountryFacts(country.code).photo;
        const status = byCode.get(country.code)?.status;
        return (
          <View style={[styles.row, { backgroundColor: colors.surface }]}>
            <Link href={`/country/${country.code}`} asChild>
              <Pressable accessibilityRole="link" style={styles.rowLink}>
                {photo ? (
                  <Image
                    source={photoSource(cardPhoto(photo))}
                    style={[styles.thumb, { backgroundColor: colors.surfaceMuted }]}
                    accessibilityIgnoresInvertColors
                  />
                ) : (
                  <View style={[styles.thumb, { backgroundColor: colors.surfaceMuted }]}>
                    <Text style={styles.flag}>{flagEmoji(country.code)}</Text>
                  </View>
                )}
                <View style={styles.grow}>
                  <Text style={[styles.label, { color: colors.text }]} numberOfLines={1}>
                    {flagEmoji(country.code)} {name(country.code)}
                  </Text>
                  <Text style={[styles.small, { color: colors.textMuted }]}>
                    {[
                      messages.continents[country.continent],
                      isSchengen(country.code) ? messages.explore.schengen : undefined,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
              </Pressable>
            </Link>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                status
                  ? format(messages.explore.changeMark, {
                      country: name(country.code),
                      status: messages.status[status],
                    })
                  : format(messages.explore.markCountry, { country: name(country.code) })
              }
              onPress={() => chooseStatus(country.code)}
              hitSlop={nativeSpacing.xs}
              style={[
                status ? styles.pill : styles.plus,
                {
                  backgroundColor: status ? theme.status[status].chipBackground : colors.background,
                },
              ]}
            >
              {status ? (
                <>
                  <StatusIcon status={status} color={theme.status[status].chipText} size={14} />
                  <Text style={[styles.small, { color: theme.status[status].chipText }]}>
                    {messages.status[status]}
                  </Text>
                </>
              ) : (
                <Text style={[styles.label, { color: colors.accentText }]}>+</Text>
              )}
            </Pressable>
          </View>
        );
      }}
      ItemSeparatorComponent={() => <View style={{ height: nativeSpacing.sm }} />}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: nativeSpacing.marginMobile },
  header: { gap: nativeSpacing.sm + nativeSpacing.xs, marginBottom: nativeSpacing.sm },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.md,
    minHeight: nativeMinTapSize,
  },
  input: { ...nativeTextStyles.bodyMd, flex: 1, minHeight: nativeMinTapSize },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.xs },
  chip: {
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    justifyContent: 'center',
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  section: { gap: nativeSpacing.sm },
  heading: nativeTextStyles.titleMd,
  headRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  mine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    borderRadius: nativeRadii.lg,
    padding: nativeSpacing.sm + nativeSpacing.xs,
    minHeight: nativeMinTapSize,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    borderRadius: nativeRadii.lg,
    padding: nativeSpacing.sm,
    paddingEnd: nativeSpacing.md,
  },
  rowLink: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.sm },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: nativeRadii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm,
    minHeight: 32,
  },
  plus: {
    width: 32,
    height: 32,
    borderRadius: nativeRadii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: { flex: 1 },
  flag: { fontSize: 22 },
  body: nativeTextStyles.bodyMd,
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
});
