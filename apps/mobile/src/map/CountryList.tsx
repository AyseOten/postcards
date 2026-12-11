import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  CONTINENTS,
  flagEmoji,
  getContinentProgress,
  getMarkableByContinent,
  MARK_STATUSES,
  searchMarkable,
  type Continent,
  type Country,
  type CountryCode,
  type CountryMark,
  type MarkStatus,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import {
  nativeMinTapSize,
  nativeRadii,
  nativeSpacing,
  nativeTextStyles,
  nativeWeight,
} from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { StatusIcon } from '../StatusIcon';
import { useStatusNames } from './useMarking';

export type Filter = 'all' | MarkStatus;
const FILTERS: readonly Filter[] = ['all', 'visited', 'lived', 'wishlist'];

interface Props {
  /** The status filter; the map above shows the same (2026-12-10, the owner). */
  filter: Filter;
  onFilter: (filter: Filter) => void;
  marks: readonly CountryMark[];
  byCode: ReadonlyMap<CountryCode, CountryMark>;
  selected: CountryCode | undefined;
  /** A row was tapped: the map selects the country and moves to it. */
  onSelect: (code: CountryCode) => void;
  /** One tap on a status; the chosen one again removes the mark. */
  onChoose: (code: CountryCode, status: MarkStatus) => void;
  /** A continent was opened: the map moves to it (2026-12-09). */
  onContinent: (continent: Continent) => void;
}

/**
 * Search, status filters and the continents under the map (SPEC.md §5.3, the owner's Stitch
 * design for mobile). Everything on the map can be done here too, which is also the path for
 * screen readers. With "Tümü", continents with marks come first and the rest wait in one box.
 */
export function CountryList({
  marks,
  byCode,
  selected,
  onSelect,
  onChoose,
  onContinent,
  filter,
  onFilter: setFilter,
}: Props) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const statusName = useStatusNames();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<ReadonlySet<Continent>>(new Set());

  const progress = useMemo(() => getContinentProgress(marks), [marks]);
  const collator = useMemo(() => new Intl.Collator(locale), [locale]);
  const matches = (country: Country) =>
    filter === 'all' || byCode.get(country.code)?.status === filter;
  const byName = (a: Country, b: Country) => collator.compare(a.name[locale], b.name[locale]);
  const searching = query.trim().length > 0;
  const results = searching ? searchMarkable(query).filter(matches) : [];
  const count = (f: Filter) =>
    f === 'all' ? marks.length : marks.filter((m) => m.status === f).length;
  const markedIn = (continent: Continent) =>
    getMarkableByContinent(continent).some((c) => byCode.has(c.code));
  const visitedIn = (continent: Continent) =>
    progress.find((p) => p.continent === continent)?.visited ?? 0;
  const ordered =
    filter === 'all'
      ? CONTINENTS.filter(markedIn).sort((a, b) => visitedIn(b) - visitedIn(a))
      : [...CONTINENTS];
  const quiet = filter === 'all' ? CONTINENTS.filter((c) => !markedIn(c)) : [];

  const toggle = (continent: Continent) => {
    const next = new Set(open);
    if (next.has(continent)) next.delete(continent);
    else {
      next.add(continent);
      onContinent(continent);
    }
    setOpen(next);
  };

  const row = (country: Country) => {
    const status = byCode.get(country.code)?.status;
    const name = country.name[locale];
    return (
      <View
        key={country.code}
        style={[styles.row, country.code === selected && { backgroundColor: colors.surfaceMuted }]}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => onSelect(country.code)}
          style={styles.place}
        >
          <Text style={[styles.body, { color: colors.text }]} numberOfLines={1}>
            {flagEmoji(country.code) ? `${flagEmoji(country.code)}  ` : ''}
            {name}
          </Text>
        </Pressable>
        <View style={styles.stamps}>
          {MARK_STATUSES.map((s) => {
            const on = status === s;
            return (
              <Pressable
                key={s}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={format(messages.list.toggle, {
                  place: name,
                  status: messages.status[s],
                })}
                hitSlop={4}
                onPress={() => onChoose(country.code, s)}
                style={[
                  styles.stamp,
                  {
                    backgroundColor: on ? theme.status[s].mapFill : colors.surface,
                    borderColor: on ? theme.status[s].mapStroke : colors.border,
                  },
                ]}
              >
                <StatusIcon
                  status={s}
                  color={on ? theme.status[s].chipText : colors.textMuted}
                  size={nativeTextStyles.bodyMd.fontSize}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  };

  const group = (continent: Continent) => {
    const countries = getMarkableByContinent(continent).filter(matches).sort(byName);
    if (!countries.length) return null;
    const p = progress.find((x) => x.continent === continent);
    const expanded = filter !== 'all' || open.has(continent);
    return (
      <View key={continent} style={[styles.group, { borderColor: colors.border }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => toggle(continent)}
          style={styles.continent}
        >
          <View style={[styles.badge, { backgroundColor: colors.background }]}>
            <Text style={[styles.small, { color: colors.accentText }]}>{p?.visited ?? 0}</Text>
          </View>
          <Text style={[styles.continentName, { color: colors.accentText }]}>
            {messages.continents[continent]}
          </Text>
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {format(messages.list.progress, { visited: p?.visited ?? 0, total: p?.total ?? 0 })}
          </Text>
          <Text style={[styles.body, { color: colors.textMuted }]} accessible={false}>
            {expanded ? '▴' : '▾'}
          </Text>
        </Pressable>
        {expanded ? countries.map(row) : null}
      </View>
    );
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={messages.list.searchPlaceholder}
        placeholderTextColor={colors.textPlaceholder}
        accessibilityLabel={messages.list.search}
        autoCorrect={false}
        clearButtonMode="while-editing"
        returnKeyType="search"
        style={[styles.search, { backgroundColor: colors.background, color: colors.text }]}
      />
      <View style={styles.filters} accessibilityLabel={messages.list.filter}>
        {FILTERS.map((f) => {
          const on = filter === f;
          return (
            <Pressable
              key={f}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setFilter(f)}
              style={[styles.filter, { backgroundColor: on ? colors.primary : colors.background }]}
            >
              {f !== 'all' ? (
                <View style={[styles.dot, { backgroundColor: theme.status[f].mapFill }]} />
              ) : null}
              <Text style={[styles.small, { color: on ? colors.onPrimary : colors.text }]}>
                {f === 'all' ? messages.list.all : statusName[f]} {count(f)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {searching ? (
        results.length ? (
          <View>{results.map(row)}</View>
        ) : (
          <Text style={[styles.body, { color: colors.textMuted }]}>{messages.list.noResults}</Text>
        )
      ) : (
        <>
          <View>{ordered.map(group)}</View>
          {quiet.length > 0 ? (
            <View style={[styles.quiet, { backgroundColor: colors.background }]}>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {messages.list.unmarked}
              </Text>
              <View style={styles.quietChips}>
                {quiet.map((continent) => {
                  const p = progress.find((x) => x.continent === continent);
                  return (
                    <Pressable
                      key={continent}
                      accessibilityRole="button"
                      onPress={() => {
                        setFilter('all');
                        onContinent(continent);
                      }}
                      style={[styles.quietChip, { backgroundColor: colors.surface }]}
                    >
                      <Text style={[styles.small, { color: colors.text }]}>
                        {messages.continents[continent]}{' '}
                        {format(messages.list.progress, {
                          visited: p?.visited ?? 0,
                          total: p?.total ?? 0,
                        })}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: nativeRadii.xl,
    padding: nativeSpacing.md,
    gap: nativeSpacing.sm + nativeSpacing.xs,
  },
  search: {
    ...nativeTextStyles.bodyMd,
    minHeight: nativeMinTapSize,
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.xs + nativeSpacing.xs / 2 },
  filter: {
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.xs,
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
  },
  dot: { width: nativeSpacing.sm, height: nativeSpacing.sm, borderRadius: nativeRadii.full },
  group: { borderBottomWidth: StyleSheet.hairlineWidth },
  continent: {
    minHeight: nativeMinTapSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm + nativeSpacing.xs / 2,
  },
  badge: {
    width: nativeSpacing.lg + nativeSpacing.xs,
    height: nativeSpacing.lg + nativeSpacing.xs,
    borderRadius: nativeRadii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continentName: { ...nativeTextStyles.bodyMd, ...nativeWeight('500'), flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    borderRadius: nativeRadii.base,
    paddingStart: nativeSpacing.xs,
  },
  place: { flex: 1, minHeight: nativeMinTapSize, justifyContent: 'center' },
  stamps: { flexDirection: 'row', gap: nativeSpacing.xs },
  stamp: {
    width: nativeMinTapSize - nativeSpacing.sm,
    height: nativeMinTapSize - nativeSpacing.sm,
    borderRadius: nativeRadii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quiet: {
    borderRadius: nativeRadii.lg,
    padding: nativeSpacing.sm + nativeSpacing.xs,
    gap: nativeSpacing.sm,
  },
  quietChips: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.sm },
  quietChip: {
    borderRadius: nativeRadii.base,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
    paddingVertical: nativeSpacing.xs,
  },
  body: nativeTextStyles.bodyMd,
  small: nativeTextStyles.labelSm,
});
