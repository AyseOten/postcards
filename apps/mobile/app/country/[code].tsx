import { useState, type ReactNode } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, Stack, useLocalSearchParams } from 'expo-router';
import { checkedMonth, money, useMarks, useMemories, useRatings, useTrips } from '@postcards/app';
import {
  averageScore,
  canRate,
  convert,
  flagEmoji,
  getCuratedTips,
  getMarkable,
  getPlaceName,
  getSchengenVisaStats,
  getVisaTip,
  isSchengen,
  MARK_STATUSES,
  postcardsForCountry,
  RATING_CATEGORIES,
  RATING_SCORES,
  SCHENGEN_VISA_STATS_SOURCE,
  tripOfMemory,
  visitYear,
  type CountryCode,
  type MarkStatus,
} from '@postcards/core';
import { getCountryFacts } from '@postcards/core/facts';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { Screen } from '../../src/Screen';
import { StatusIcon } from '../../src/StatusIcon';
import { useI18n } from '../../src/i18n';
import { photoSource } from '../../src/photos';
import { useMoney } from '../../src/money';
import { stores } from '../../src/repositories';
import { useTheme } from '../../src/theme';
import { TripPlaces } from '../../src/trips/TripPlaces';
import { Card } from '../../src/ui/Card';

/** The Turkish foreign ministry's consular site, with visa rules by country (as on the web). */
const VISA_INFO_URL = 'https://www.konsolosluk.gov.tr/';
/** The EU Delegation to Türkiye on the visa cascade for Turkish citizens (as on the web). */
const CASCADE_INFO_URL =
  'https://www.eeas.europa.eu/delegations/t%C3%BCrkiye/more-favourable-visa-rules-turkish-citizens-applying-schengen-visas_en';
/** Rating categories shown before "N başlık daha", as on the web. */
const FIRST_SHOWN = 4;

/**
 * A country's own page on the phone (the owner's Stitch "Keşfet ülke detayı"; logic 1:1 with the
 * web's CountryPage): the photo, the status, "Kısaca" (currency with today's rate, the visa for a
 * Turkish passport), "Bilmen gerekenler", the user's ratings, memories from their trips and
 * their lists.
 */
export default function CountryScreen() {
  const { code: raw } = useLocalSearchParams<{ code: string }>();
  const code = (raw ?? '').toUpperCase() as CountryCode;
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { byCode, loaded, setStatus, remove } = useMarks(stores.marks);
  const { ratings, tap } = useRatings(stores.ratings);
  const { memories } = useMemories(stores.postcards);
  const { trips } = useTrips(stores.trips, null);
  const { home, rates } = useMoney();
  const [allRatings, setAllRatings] = useState(false);

  const name = getPlaceName(code)?.[locale] ?? code;
  const facts = getCountryFacts(code);
  const continent = getMarkable(code)?.continent;
  const mark = byCode.get(code);
  const beenThere = canRate(mark);
  const rating = ratings.find((r) => r.countryCode === code);
  const countryMemories = postcardsForCountry(memories, code);
  const forTurkey = locale === 'tr';
  const visa = forTurkey ? getVisaTip(code) : undefined;
  /** Schengen numbers and the cascade are for Turkish passports, as on the web. */
  const schengen = forTurkey ? getSchengenVisaStats(code) : undefined;
  const percent = (value: number) =>
    new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(value);
  const tips = getCuratedTips(code);
  const lastChecked = tips
    .map((t) => t.checked)
    .sort()
    .at(-1);
  const label: Record<MarkStatus, string> = {
    visited: messages.status.visited,
    lived: messages.status.lived,
    wishlist: messages.status.wishlistShort,
  };

  /** "1 $ = 51,04 ₺": the smallest round amount worth at least 1 at home, as on the web. */
  const rateLine = (currency: string) => {
    if (!rates || currency === home) return undefined;
    for (const unit of [1, 10, 100, 1000]) {
      const value = convert(unit, currency, home, rates);
      if (value === undefined) return undefined;
      if (value >= 1 || unit === 1000)
        return `${money(locale, unit, currency, 0)} = ${money(locale, value, home)}`;
    }
    return undefined;
  };
  const rateDate = rates
    ? new Date(`${rates.date}T12:00:00Z`).toLocaleDateString(locale, {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
      })
    : undefined;
  const memoryWhen = (date?: string) => {
    if (!date) return undefined;
    const [year, month] = date.split('-').map(Number);
    if (!month) return String(year);
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
      new Date(Date.UTC(year ?? 2026, month - 1, 15)),
    );
  };

  function choose(status: MarkStatus) {
    if (mark?.status === status) void remove(code);
    else void setStatus(code, status);
  }

  const average = rating ? averageScore(rating) : undefined;
  const shownCategories = allRatings ? RATING_CATEGORIES : RATING_CATEGORIES.slice(0, FIRST_SHOWN);
  const factRow = (title: string, body: ReactNode) => (
    <View style={[styles.fact, styles.factCell, { backgroundColor: colors.background }]}>
      <Text style={[styles.small, { color: colors.textMuted }]}>{title}</Text>
      {body}
    </View>
  );
  const link = (text: string, url: string) => (
    <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(url)}>
      <Text style={[styles.small, styles.link, { color: colors.accentText }]}>{text} ↗</Text>
    </Pressable>
  );

  return (
    <Screen>
      <Stack.Screen options={{ title: name }} />

      {/* Hero */}
      <View style={[styles.hero, { backgroundColor: colors.surface }]}>
        {facts.photo ? (
          <View>
            <Image
              source={photoSource(facts.photo.url)}
              style={[styles.photo, { backgroundColor: colors.surfaceMuted }]}
              accessibilityIgnoresInvertColors
            />
            <Pressable
              accessibilityRole="link"
              onPress={() => facts.photo && void Linking.openURL(facts.photo.page)}
              style={styles.credit}
            >
              <Text style={styles.creditText} numberOfLines={1}>
                {format(messages.facts.photo, {
                  author: facts.photo.author,
                  licence: facts.photo.licence,
                })}
              </Text>
            </Pressable>
          </View>
        ) : null}
        <View style={styles.heroBody}>
          <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
            {flagEmoji(code)} {name}
          </Text>
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {[
              continent && messages.continents[continent],
              isSchengen(code) ? messages.explore.schengen : undefined,
              beenThere && mark ? visitYear(mark) : undefined,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <View style={styles.statuses}>
            {MARK_STATUSES.map((option) => {
              const on = mark?.status === option;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on, disabled: !loaded }}
                  disabled={!loaded}
                  onPress={() => choose(option)}
                  style={[
                    styles.status,
                    {
                      backgroundColor: on ? theme.status[option].chipBackground : colors.background,
                      borderColor: on ? theme.status[option].chipText : 'transparent',
                    },
                  ]}
                >
                  <StatusIcon
                    status={option}
                    color={on ? theme.status[option].chipText : colors.textMuted}
                    size={16}
                  />
                  <Text
                    style={[
                      styles.label,
                      { color: on ? theme.status[option].chipText : colors.text },
                    ]}
                  >
                    {label[option]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {/* Kısaca */}
      {(facts.currencies?.length || forTurkey) && (
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.headRow}>
            <Text style={[styles.heading, { color: colors.accentText }]} accessibilityRole="header">
              {messages.facts.title}
            </Text>
            {lastChecked ? (
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {format(messages.curated.checked, { month: checkedMonth(lastChecked, locale) })}
              </Text>
            ) : null}
          </View>
          {/* Two by two, side by side (owner, 2026-12-11). */}
          <View style={styles.factGrid}>
            {facts.currencies?.length
              ? factRow(
                  messages.facts.currency,
                  <>
                    <Text style={[styles.label, { color: colors.text }]}>
                      {facts.currencies
                        .map((c) => [c, rateLine(c)].filter(Boolean).join(' · '))
                        .join(', ')}
                    </Text>
                    {rateDate && facts.currencies.some((c) => rateLine(c)) ? (
                      <Text style={[styles.small, { color: colors.textMuted }]}>
                        {format(messages.facts.rateNote, { date: rateDate })}
                      </Text>
                    ) : null}
                  </>,
                )
              : null}
            {visa?.summary
              ? factRow(
                  messages.facts.visa,
                  <>
                    <Text style={[styles.label, { color: colors.text }]}>
                      {visa.summary[locale]}
                    </Text>
                    {visa.link ? link(messages.curated.source, visa.link) : null}
                  </>,
                )
              : forTurkey
                ? factRow(
                    messages.facts.visa,
                    <>
                      {isSchengen(code) ? (
                        <Text style={[styles.label, { color: colors.text }]}>
                          {messages.facts.schengenVisa}
                        </Text>
                      ) : null}
                      {link(messages.facts.visaCheck, VISA_INFO_URL)}
                    </>,
                  )
                : null}
            {schengen
              ? factRow(
                  format(messages.facts.schengen, { year: schengen.year }),
                  <>
                    <Text style={[styles.label, { color: colors.text }]}>
                      {format(messages.facts.schengenStats, {
                        share: percent(schengen.multipleEntryShare),
                        refusal: percent(schengen.refusalRate),
                      })}
                    </Text>
                    {link(
                      format(messages.facts.schengenApplied, {
                        count: schengen.applied.toLocaleString(locale),
                      }),
                      SCHENGEN_VISA_STATS_SOURCE.url,
                    )}
                  </>,
                )
              : null}
            {forTurkey && isSchengen(code)
              ? factRow(
                  messages.facts.cascade,
                  <>
                    <Text style={[styles.label, { color: colors.text }]}>
                      {messages.facts.cascadeShort}
                    </Text>
                    {link(messages.curated.source, CASCADE_INFO_URL)}
                  </>,
                )
              : null}
          </View>
        </View>
      )}

      {/* Bilmen gerekenler */}
      {tips.some((t) => t.topic !== 'visa') ? (
        <Card title={messages.curated.tipsTitle}>
          {tips
            .filter((t) => t.topic !== 'visa')
            .map((tip, index) => (
              <View key={index} style={styles.tip}>
                <Text style={[styles.label, { color: colors.text }]}>
                  {messages.curated.topics[tip.topic]}
                  {tip.passport ? ` · ${messages.curated.forPassport}` : ''}
                </Text>
                <Text style={[styles.body, { color: colors.textMuted }]}>{tip.text[locale]}</Text>
                {tip.link ? link(messages.curated.source, tip.link) : null}
              </View>
            ))}
        </Card>
      ) : null}

      {/* Lists: the same rows as the trip's "Yerler & alınacaklar"; added and ticked here. */}
      <TripPlaces countries={[code]} country={code} title={messages.lists.title} editable open />

      {/* Ratings */}
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <View style={styles.headRow}>
          <Text style={[styles.heading, { color: colors.accentText }]} accessibilityRole="header">
            {messages.ratings.title}
          </Text>
          {average !== undefined ? (
            <Text style={[styles.small, { color: colors.accentText }]}>
              {format(messages.ratings.average, {
                value: average.toLocaleString(locale, { maximumFractionDigits: 1 }),
              })}
            </Text>
          ) : null}
        </View>
        {beenThere ? (
          <>
            {shownCategories.map((category) => {
              const current = rating?.scores[category];
              const categoryName = messages.ratings.categories[category];
              return (
                <View
                  key={category}
                  style={styles.ratingRow}
                  accessibilityLabel={
                    current
                      ? format(messages.ratings.group, { category: categoryName, score: current })
                      : format(messages.ratings.groupEmpty, { category: categoryName })
                  }
                >
                  <Text style={[styles.label, styles.grow, { color: colors.text }]}>
                    {categoryName}
                  </Text>
                  {RATING_SCORES.map((score) => {
                    const on = current !== undefined && score <= current;
                    return (
                      <Pressable
                        key={score}
                        accessibilityRole="button"
                        accessibilityLabel={`${categoryName}: ${format(messages.ratings.score, { score })}`}
                        accessibilityState={{ selected: current === score }}
                        onPress={() => void tap(code, category, score)}
                        style={[
                          styles.score,
                          { backgroundColor: on ? colors.primary : colors.background },
                        ]}
                      >
                        <Text
                          style={[
                            styles.small,
                            { color: on ? colors.onPrimary : colors.textMuted },
                          ]}
                        >
                          {score}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              );
            })}
            <Pressable accessibilityRole="button" onPress={() => setAllRatings((v) => !v)}>
              <Text style={[styles.label, { color: colors.accentText }]}>
                {allRatings
                  ? messages.ratings.less
                  : format(messages.ratings.more, {
                      count: RATING_CATEGORIES.length - FIRST_SHOWN,
                    })}
              </Text>
            </Pressable>
          </>
        ) : (
          <View style={[styles.fact, { backgroundColor: colors.background }]}>
            <Text style={[styles.label, { color: colors.text }]}>{messages.ratings.locked}</Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {messages.ratings.lockedHint}
            </Text>
          </View>
        )}
      </View>

      {/* Memories, written in trips (2026-12-10): shown here with their trip. */}
      {beenThere || countryMemories.length ? (
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.headRow}>
            <Text style={[styles.heading, { color: colors.accentText }]} accessibilityRole="header">
              {messages.memories.title}
            </Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {messages.memories.fromTrips}
            </Text>
          </View>
          {countryMemories.length ? (
            countryMemories.map((memory) => {
              const trip = tripOfMemory(memory, trips);
              const body = (
                <View style={[styles.memory, { backgroundColor: colors.background }]}>
                  <Text style={[styles.small, { color: colors.textMuted }]}>
                    {[memoryWhen(memory.date), trip?.title].filter(Boolean).join(' · ')}
                  </Text>
                  <Text style={[styles.body, { color: colors.text }]} numberOfLines={4}>
                    {memory.text}
                  </Text>
                  {memory.companions?.length || memory.places ? (
                    <Text style={[styles.small, { color: colors.textMuted }]}>
                      {[memory.companions?.join(', '), memory.places].filter(Boolean).join(' · ')}
                    </Text>
                  ) : null}
                </View>
              );
              return trip ? (
                <Link key={memory.id} href={`/trip/${trip.id}`} asChild>
                  <Pressable
                    accessibilityRole="link"
                    accessibilityHint={format(messages.memories.fromTrip, { trip: trip.title })}
                  >
                    {body}
                  </Pressable>
                </Link>
              ) : (
                <View key={memory.id}>{body}</View>
              );
            })
          ) : (
            <Text style={[styles.body, { color: colors.textMuted }]}>
              {messages.memories.emptyTrips}
            </Text>
          )}
        </View>
      ) : null}
    </Screen>
  );
}

/** A crash on this screen shows the friendly crash page instead of a red screen. */
export { CrashScreen as ErrorBoundary } from '../../src/CrashScreen';

const styles = StyleSheet.create({
  hero: { borderRadius: nativeRadii.xl, overflow: 'hidden' },
  // An explicit height: a bundled photo otherwise draws at its own size (2026-12-11).
  photo: { width: '100%', height: 200 },
  factGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  credit: {
    position: 'absolute',
    right: nativeSpacing.sm,
    bottom: nativeSpacing.sm,
    maxWidth: '80%',
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: nativeRadii.sm,
    paddingHorizontal: nativeSpacing.xs,
  },
  creditText: { ...nativeTextStyles.labelSm, color: '#fff' },
  heroBody: { padding: nativeSpacing.md, gap: nativeSpacing.xs },
  title: nativeTextStyles.headlineSm,
  statuses: { flexDirection: 'row', gap: nativeSpacing.xs, marginTop: nativeSpacing.sm },
  status: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: nativeMinTapSize,
    borderRadius: nativeRadii.md,
    borderWidth: 1,
  },
  card: { borderRadius: nativeRadii.xl, padding: nativeSpacing.md, gap: nativeSpacing.sm },
  heading: nativeTextStyles.titleMd,
  headRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: nativeSpacing.sm,
  },
  factCell: { flexBasis: '46%', flexGrow: 1 },
  fact: {
    borderRadius: nativeRadii.md,
    padding: nativeSpacing.sm + nativeSpacing.xs,
    gap: 2,
  },
  tip: { gap: 2, paddingVertical: nativeSpacing.xs },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.xs },
  score: {
    width: 32,
    height: 32,
    borderRadius: nativeRadii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memory: { borderRadius: nativeRadii.md, padding: nativeSpacing.sm + nativeSpacing.xs, gap: 4 },
  link: { textDecorationLine: 'underline' },
  grow: { flex: 1 },
  body: nativeTextStyles.bodyMd,
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
});
