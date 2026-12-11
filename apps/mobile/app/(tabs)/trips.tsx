import { useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { money, newId, notifyDataChanged, useMarks, useMemories, useTrips } from '@postcards/app';
import { retireAutoTripsOnce } from '@postcards/data';
import {
  autoTrip,
  flagEmoji,
  getPlaceName,
  searchMarkable,
  totalIn,
  type Country,
  localDay,
  memoriesOfTrip,
  newTrip,
  pastTripsByYear,
  sortTrips,
  tripCountries,
  tripStatus,
  tripSuggestions,
  type CountryCode,
  type Trip,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { Screen } from '../../src/Screen';
import { useI18n } from '../../src/i18n';
import { documents, storage, stores } from '../../src/repositories';
import { useTheme } from '../../src/theme';
import { useMoney } from '../../src/money';
import { TripCard } from '../../src/trips/TripCard';
import { Button } from '../../src/ui/Button';
import { Icon, type IconName } from '../../src/ui/Icon';
import { DateRangeField } from '../../src/ui/DateField';
import { SearchField } from '../../src/ui/SearchField';
import { showMenu } from '../../src/ui/ActionMenu';

type Filter = 'all' | 'upcoming' | 'undated' | 'past';
const FILTERS: readonly Filter[] = ['all', 'upcoming', 'undated', 'past'];

/**
 * The Seyahatler tab on the phone (the owner's Stitch design, 2026-12-10): one "Yeni seyahat"
 * button, status filters within thumb's reach, upcoming trips with a countdown and a route strip,
 * the undated trips that marking a country adds, and past trips by year.
 */
export default function TripsTab() {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { trips, loaded, save } = useTrips(stores.trips, stores.marks);
  const { marks } = useMarks(stores.marks);
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  // Countries you have been to that are in no trip yet (ADR 0032, revised 2026-12-10).
  const suggestions = loaded ? tripSuggestions(marks, trips) : [];
  /** Makes the suggested country a real trip and opens it for dates or a memory. */
  const fromSuggestion = async (code: CountryCode, next: 'dates' | 'memory') => {
    const trip = autoTrip(code, trips, { trip: newId(), stop: newId() }, name(code), new Date());
    if (!trip || !(await save(trip))) return;
    router.push(next === 'dates' ? `/trip/${trip.id}?edit=dates` : `/trip/${trip.id}?memory=new`);
  };
  const askSuggestion = (code: CountryCode) =>
    showMenu(name(code), format(messages.trips.suggestionText, { country: name(code) }), [
      { text: messages.trips.cancel, style: 'cancel' },
      { text: messages.memories.add, onPress: () => void fromSuggestion(code, 'memory') },
      { text: messages.trips.suggestionDates, onPress: () => void fromSuggestion(code, 'dates') },
    ]);
  const { memories } = useMemories(stores.postcards);
  const [filter, setFilter] = useState<Filter>('all');
  // Once per device: the old automatic trips nobody touched become suggestions (2026-12-10).
  useEffect(() => {
    if (!loaded) return;
    void retireAutoTripsOnce(stores.trips, stores.postcards, () => storage)
      .then((count) => {
        if (count) notifyDataChanged();
      })
      .catch(() => undefined);
  }, [loaded]);
  // Files of documents that were removed, or whose trip is gone, are freed here (spec 3.5 §5.4).
  const tripIds = loaded ? trips.map((t) => t.id).join(',') : undefined;
  useEffect(() => {
    if (tripIds === undefined) return;
    void documents.purge(tripIds ? tripIds.split(',') : []).catch(() => undefined);
  }, [tripIds]);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  // As on the web: a first stop and dates may be given right away.
  const [country, setCountry] = useState<CountryCode>();
  const [dates, setDates] = useState<{ start?: string; end?: string }>({});
  const { home, rates } = useMoney();
  /** A past trip's spending in the home currency, for its card; private, never shared. */
  const spent = (trip: Trip) =>
    trip.expenses.length
      ? money(locale, totalIn(trip.expenses, home, rates).total, home)
      : undefined;

  const today = localDay(new Date());
  const sorted = useMemo(() => sortTrips(trips, today), [trips, today]);
  const ahead = sorted.filter((t) => ['upcoming', 'ongoing'].includes(tripStatus(t, today)));
  const undated = sorted.filter((t) => tripStatus(t, today) === 'undated');
  const years = useMemo(() => pastTripsByYear(trips, today), [trips, today]);
  const pastCount = years.reduce((sum, [, list]) => sum + list.length, 0);
  const count: Record<Filter, number> = {
    all: trips.length,
    upcoming: ahead.length,
    undated: undated.length + suggestions.length,
    past: pastCount,
  };
  const label: Record<Filter, string> = {
    all: messages.list.all,
    upcoming: messages.trips.filterUpcoming,
    undated: messages.trips.filterUndated,
    past: messages.trips.filterPast,
  };
  const shows = (f: Filter) => filter === 'all' || filter === f;
  const [undatedToggled, setUndatedOpen] = useState(false);
  /** The "Tarihsiz" filter opens the section; under "Tümü" it starts closed. */
  const undatedOpen = filter === 'undated' || undatedToggled;
  const undatedCount = new Set([
    ...undated.flatMap(tripCountries),
    ...suggestions.map((m) => m.countryCode),
  ]).size;

  const canCreate = Boolean(title.trim() || country);
  async function create() {
    const result = newTrip(
      newId(),
      {
        title: title.trim() || (country ? name(country) : ''),
        ...(dates.start ? { start: dates.start } : {}),
        ...(dates.end ? { end: dates.end } : {}),
        stops: country ? [{ id: newId(), countryCode: country }] : [],
      },
      new Date(),
    );
    if (!result.ok) return;
    if (await save(result.trip)) {
      setTitle('');
      setCountry(undefined);
      setDates({});
      setCreating(false);
      // As on the web: the new trip opens.
      router.push(`/trip/${result.trip.id}`);
    }
  }

  /** A section title as in the design: an icon, the title, a count or a rule on the right. */
  const heading = (
    text: string,
    meta?: string,
    icon?: { name: IconName; color: string },
    rule = false,
  ) => (
    <View style={styles.sectionHead}>
      <View style={styles.sectionTitleRow}>
        {icon ? <Icon name={icon.name} size={17} color={icon.color} /> : null}
        <Text
          style={[styles.sectionTitle, { color: colors.accentText }]}
          accessibilityRole="header"
        >
          {text}
        </Text>
      </View>
      {rule ? <View style={[styles.rule, { backgroundColor: colors.border }]} /> : null}
      {meta ? <Text style={[styles.small, { color: colors.textMuted }]}>{meta}</Text> : null}
    </View>
  );
  /** "Tarihsiz": an undated trip or a marked country, with "Tarih ekle" (2026-12-11 design). */
  const undatedCard = (
    key: string,
    code: CountryCode | undefined,
    title: string,
    stops: number,
    onOpen: () => void,
    onDates: () => void,
  ) => (
    <Pressable
      key={key}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${messages.trips.datesNone}`}
      onPress={onOpen}
      style={[styles.undated, { backgroundColor: colors.surface, shadowColor: colors.primary }]}
    >
      <View style={styles.undatedTop}>
        <View style={styles.headText}>
          <Text style={[styles.cardTitle, { color: colors.accentText }]}>{title}</Text>
          <Text style={[styles.body, { color: colors.textMuted }]}>{messages.trips.datesNone}</Text>
        </View>
        {code ? <Text style={styles.bigFlag}>{flagEmoji(code) ?? code}</Text> : null}
      </View>
      <View style={styles.undatedBottom}>
        <Text
          style={[
            styles.small,
            styles.stopChip,
            { color: colors.accentText, backgroundColor: colors.mapOcean },
          ]}
        >
          {[code ? name(code) : undefined, format(messages.trips.stopsCount, { count: stops })]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${title}: ${messages.trips.suggestionDates}`}
          onPress={onDates}
          style={[styles.dateButton, { backgroundColor: colors.surfaceMuted }]}
        >
          <Icon name="calendar-today" size={14} color={colors.accentText} />
          <Text style={[styles.small, { color: colors.accentText }]}>
            {messages.trips.suggestionDates}
          </Text>
        </Pressable>
      </View>
    </Pressable>
  );
  const card = (trip: Trip) => (
    <TripCard
      key={trip.id}
      trip={trip}
      today={today}
      memories={
        tripStatus(trip, today) === 'past' ? memoriesOfTrip(trip, memories, trips).length : 0
      }
      {...(tripStatus(trip, today) === 'past' ? { spent: spent(trip) } : {})}
    />
  );

  return (
    <Screen>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
            {messages.trips.title}
          </Text>
          {trips.length ? (
            <Text style={[styles.body, { color: colors.textMuted }]}>
              {`${trips.length} ${messages.trips.summaryTrips.toLocaleLowerCase(locale)} · ${
                new Set(trips.flatMap(tripCountries)).size
              } ${messages.trips.summaryCountries.toLocaleLowerCase(locale)}`}
            </Text>
          ) : null}
        </View>
        {!creating ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.trips.new}
            onPress={() => setCreating(true)}
            style={[styles.primary, { backgroundColor: colors.primary }]}
          >
            <Icon name="add" size={16} color={colors.onPrimary} />
            <Text style={[styles.label, { color: colors.onPrimary }]}>{messages.trips.new}</Text>
          </Pressable>
        ) : null}
      </View>

      {creating ? (
        <View style={[styles.form, { backgroundColor: colors.surface }]}>
          <Text style={[styles.label, { color: colors.text }]}>{messages.trips.name}</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={messages.trips.namePlaceholder}
            placeholderTextColor={colors.textPlaceholder}
            accessibilityLabel={messages.trips.name}
            autoFocus
            returnKeyType="next"
            style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
          />
          <SearchField<Country>
            label={messages.trips.firstStop}
            placeholder={messages.trips.countryPlaceholder}
            chosen={country ? name(country) : undefined}
            search={searchMarkable}
            keyOf={(c) => c.code}
            labelOf={(c) => c.name[locale]}
            onChoose={(c) => setCountry(c.code)}
          />
          <DateRangeField
            startLabel={messages.trips.start}
            endLabel={messages.trips.end}
            start={dates.start}
            end={dates.end}
            onChange={setDates}
            clearLabel={messages.trips.clearDate}
          />
          <View style={styles.formButtons}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setCreating(false)}
              style={[styles.secondary, { backgroundColor: colors.surfaceMuted }]}
            >
              <Text style={[styles.label, { color: colors.text }]}>{messages.trips.cancel}</Text>
            </Pressable>
            <Button
              label={messages.trips.create}
              kind="primary"
              disabled={!canCreate}
              onPress={() => create()}
            />
          </View>
        </View>
      ) : null}

      {loaded && trips.length === 0 && suggestions.length === 0 && !creating ? (
        // What a trip gives and one clear start, as on the web (2026-12-10 feedback).
        <View style={[styles.empty, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, styles.center, { color: colors.accentText }]}>
            {messages.trips.emptyTitle}
          </Text>
          <Text style={[styles.body, styles.center, { color: colors.textMuted }]}>
            {messages.trips.emptyText}
          </Text>
          <View style={styles.features}>
            {messages.trips.emptyFeatures.map((feature) => (
              <Text key={feature} style={[styles.body, { color: colors.text }]}>
                ✓ {feature}
              </Text>
            ))}
          </View>
          <Button
            label={`+ ${messages.trips.new}`}
            kind="primary"
            onPress={() => setCreating(true)}
          />
          <Text style={[styles.small, styles.center, { color: colors.textMuted }]}>
            {messages.trips.emptyHint}
          </Text>
        </View>
      ) : null}

      {trips.length > 0 ? (
        <View style={styles.filters} accessibilityLabel={messages.trips.filterLabel}>
          {FILTERS.map((f) => {
            const on = filter === f;
            return (
              <Pressable
                key={f}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setFilter(f)}
                style={[
                  styles.filter,
                  {
                    backgroundColor: on ? colors.surfaceMuted : colors.surface,
                    shadowColor: colors.primary,
                    shadowOpacity: on ? 0 : 0.04,
                  },
                ]}
              >
                <Text style={[styles.small, { color: on ? colors.accentText : colors.textMuted }]}>
                  {label[f]} {count[f]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {shows('upcoming') && ahead.length > 0 ? (
        <View style={styles.section}>
          {heading(
            messages.trips.upcoming,
            format(messages.trips.planCount, { count: ahead.length }),
            { name: 'flight-takeoff', color: theme.status.wishlist.mapStroke },
          )}
          {ahead.map(card)}
        </View>
      ) : null}

      {shows('past')
        ? years.map(([year, list]) => (
            <View key={year} style={styles.section}>
              {heading(
                `${label.past} · ${year}`,
                undefined,
                { name: 'history', color: theme.status.visited.mapStroke },
                true,
              )}
              {list.map(card)}
              {/* Year summaries left the list (2026-12-11: too busy); Travel Replay later. */}
            </View>
          ))
        : null}
      {shows('undated') && undated.length + suggestions.length > 0 ? (
        // At the bottom and closed at first (owner, 2026-12-11): the dated trips come first.
        <View style={styles.section}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: undatedOpen }}
            accessibilityLabel={`${messages.trips.undated}, ${undatedCount}`}
            onPress={() => setUndatedOpen((open) => !open)}
            style={styles.toggle}
          >
            <View style={styles.grow}>
              {heading(
                messages.trips.undated,
                format(messages.explore.count, { count: undatedCount }),
                { name: 'event-busy', color: colors.textMuted },
              )}
            </View>
            <Icon
              name={undatedOpen ? 'expand-less' : 'expand-more'}
              size={22}
              color={colors.textMuted}
            />
          </Pressable>
          {undatedOpen ? (
            <>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {messages.trips.undatedHint}
              </Text>
              {undated.map((trip) =>
                undatedCard(
                  trip.id,
                  tripCountries(trip)[0],
                  trip.title,
                  trip.stops.length,
                  () => router.push(`/trip/${trip.id}`),
                  () => router.push(`/trip/${trip.id}?edit=dates`),
                ),
              )}
              {suggestions.map((mark) =>
                undatedCard(
                  mark.countryCode,
                  mark.countryCode,
                  name(mark.countryCode),
                  1,
                  () => askSuggestion(mark.countryCode),
                  () => void fromSuggestion(mark.countryCode, 'dates'),
                ),
              )}
            </>
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    minHeight: nativeMinTapSize,
  },
  grow: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.sm },
  headText: { flex: 1, gap: nativeSpacing.xs / 2 },
  title: nativeTextStyles.headlineLg,
  cardTitle: nativeTextStyles.titleMd,
  sectionTitle: nativeTextStyles.titleMd,
  body: nativeTextStyles.bodyMd,
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
  // The design's single navy action: 36 high, 10 radius, an add icon.
  primary: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.xs,
    borderRadius: 10,
    paddingHorizontal: 14,
  },
  secondary: {
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    justifyContent: 'center',
    borderRadius: nativeRadii.base,
    paddingHorizontal: nativeSpacing.md - nativeSpacing.xs / 2,
  },
  form: { borderRadius: nativeRadii.xl, padding: nativeSpacing.md, gap: nativeSpacing.sm },
  empty: {
    alignItems: 'center',
    borderRadius: nativeRadii.xl,
    padding: nativeSpacing.lg,
    gap: nativeSpacing.sm,
  },
  features: { alignSelf: 'stretch', gap: nativeSpacing.xs },
  center: { textAlign: 'center' },
  input: {
    ...nativeTextStyles.bodyMd,
    minHeight: nativeMinTapSize,
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  formButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpacing.sm },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.xs + nativeSpacing.xs / 2 },
  // Soft chips (2026-12-11 design): the chosen one tinted, the others white with a faint shadow.
  filter: {
    height: 32,
    justifyContent: 'center',
    borderRadius: nativeRadii.full,
    paddingHorizontal: 12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  section: { gap: nativeSpacing.sm + nativeSpacing.xs / 2 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  undated: {
    borderRadius: 20,
    padding: nativeSpacing.md,
    gap: 12,
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  undatedTop: { flexDirection: 'row', alignItems: 'flex-start', gap: nativeSpacing.sm },
  undatedBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: nativeSpacing.sm,
  },
  bigFlag: { fontSize: 22, lineHeight: 26 },
  stopChip: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  dateButton: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.xs,
    borderRadius: nativeRadii.sm,
    paddingHorizontal: 12,
  },
  rule: { flex: 1, height: StyleSheet.hairlineWidth },
});
