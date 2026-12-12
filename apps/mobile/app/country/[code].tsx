import { useState, type ReactNode } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  checkedMonth,
  money,
  useCommunityRatings,
  useMarks,
  useMemories,
  useRatings,
  useTrips,
} from '@postcards/app';
import {
  averageScore,
  canRate,
  communityScoreFor,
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
  type RatingCategory,
  SCHENGEN_VISA_STATS_SOURCE,
  tripOfMemory,
  visitYear,
  type CountryCode,
  type MarkStatus,
  type TipTopic,
} from '@postcards/core';
import { getCountryFacts } from '@postcards/core/facts';
import { format } from '@postcards/i18n';
import { nativeRadii, nativeTextStyles, nativeWeight } from '@postcards/tokens';
import { CountryLists } from '../../src/explore/CountryLists';
import { Screen } from '../../src/Screen';
import { useI18n } from '../../src/i18n';
import { useMoney } from '../../src/money';
import { photoSource } from '../../src/photos';
import { communityRatings, stores } from '../../src/repositories';
import { useTheme } from '../../src/theme';
import { Icon, type IconName } from '../../src/ui/Icon';

/** The Turkish foreign ministry's consular site, with visa rules by country (as on the web). */
const VISA_INFO_URL = 'https://www.konsolosluk.gov.tr/';
/** The EU Delegation to Türkiye on the visa cascade for Turkish citizens (as on the web). */
const CASCADE_INFO_URL =
  'https://www.eeas.europa.eu/delegations/t%C3%BCrkiye/more-favourable-visa-rules-turkish-citizens-applying-schengen-visas_en';
/** Rating categories shown before "N başlık daha", as on the web. */
const FIRST_SHOWN = 4;

const TIP_ICON: Record<TipTopic, IconName> = {
  visa: 'verified-user',
  season: 'wb-sunny',
  laws: 'gavel',
  money: 'payments',
  dress: 'checkroom',
  tickets: 'confirmation-number',
  transport: 'directions-transit',
  customs: 'temple-buddhist',
};

const STATUS_ICON: Record<MarkStatus, IconName> = {
  visited: 'check',
  lived: 'home',
  wishlist: 'star',
};

const shadow = {
  shadowOpacity: 0.05,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 2 },
  elevation: 1,
} as const;

/**
 * A country's own page, as in the owner's Stitch Keşfet design (light and dark, 2026-12-11):
 * "‹ Geri" and the name; the photo card with the flag, the continent and year, and the three
 * statuses; "Kısaca" with icons; "Bilmen gerekenler" with an icon per topic; "Listelerin";
 * "Senin puanların" with one filled circle per row; "Anıların" from trips. Logic 1:1 with the
 * web's CountryPage.
 */
export default function CountryScreen() {
  const { code: raw } = useLocalSearchParams<{ code: string }>();
  const code = (raw ?? '').toUpperCase() as CountryCode;
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { byCode, loaded, setStatus, remove } = useMarks(stores.marks);
  const { ratings, tap } = useRatings(stores.ratings);
  const community = useCommunityRatings(communityRatings, code);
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
  /** "Herkes 4,8 · 1.240 kişi" for a category with enough raters (Phase 2 spec §6). */
  const communityText = (category: RatingCategory) => {
    const score = community && communityScoreFor(community, category);
    return score
      ? format(messages.ratings.community, {
          value: score.average.toLocaleString(locale, {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          }),
          count: score.raters.toLocaleString(locale),
        })
      : undefined;
  };
  const countryMemories = postcardsForCountry(memories, code);
  const forTurkey = locale === 'tr';
  const visa = forTurkey ? getVisaTip(code) : undefined;
  /** Schengen numbers and the cascade are for Turkish passports, as on the web. */
  const schengen = forTurkey ? getSchengenVisaStats(code) : undefined;
  const percent = (value: number) =>
    new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(value);
  const tips = getCuratedTips(code).filter((t) => t.topic !== 'visa');
  const lastChecked = getCuratedTips(code)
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
  /** "JPY (¥)": the code with its sign, from the money format. */
  const currencyName = (c: string) => {
    const sign = money(locale, 0, c, 0).replace(/[\d\s.,]/g, '');
    return sign && sign !== c ? `${c} (${sign})` : c;
  };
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
  const card = [
    styles.card,
    shadow,
    { backgroundColor: colors.surface, shadowColor: colors.primary },
  ];
  const link = (text: string, url: string) => (
    <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(url)}>
      <Text style={[styles.small, styles.link, { color: colors.accentText }]}>{text} ↗</Text>
    </Pressable>
  );
  const fact = (icon: IconName, title: string, body: ReactNode) => (
    <View style={[styles.fact, { backgroundColor: colors.background }]}>
      <View style={styles.factHead}>
        <Icon name={icon} size={15} color={colors.textMuted} />
        <Text style={[styles.small, styles.grow, { color: colors.textMuted }]}>{title}</Text>
      </View>
      {body}
    </View>
  );
  const tipTint = [
    { background: theme.status.wishlist.chipBackground, color: theme.status.wishlist.mapStroke },
    { background: theme.status.visited.chipBackground, color: theme.status.visited.mapStroke },
    { background: colors.surfaceMuted, color: colors.accentText },
  ];

  return (
    <Screen stickyHeader>
      {/* The design's header: "‹ Geri" as a pill, the country's name in the middle. */}
      <View style={[styles.header, { backgroundColor: colors.background }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={messages.countryPage.back}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/explore'))}
          style={[
            styles.back,
            shadow,
            { backgroundColor: colors.surface, shadowColor: colors.primary },
          ]}
        >
          <Icon name="chevron-left" size={18} color={colors.accentText} />
          <Text style={[styles.label, { color: colors.accentText }]}>
            {messages.countryPage.back}
          </Text>
        </Pressable>
        <Text
          style={[styles.title, styles.headerTitle, { color: colors.accentText }]}
          numberOfLines={1}
        >
          {name}
        </Text>
        <View style={styles.side} />
      </View>

      {/* Photo card */}
      <View
        style={[
          styles.hero,
          shadow,
          { backgroundColor: colors.surface, shadowColor: colors.primary },
        ]}
      >
        {facts.photo ? (
          <View style={styles.photoWrap}>
            <Image
              source={photoSource(facts.photo.url)}
              style={styles.photo}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.1)', 'rgba(0,0,0,0.55)']}
              locations={[0, 0.5, 1]}
              style={StyleSheet.absoluteFill}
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
          <View style={styles.nameRow}>
            <Text style={styles.flag}>{flagEmoji(code)}</Text>
            <View>
              <Text
                style={[styles.headline, { color: colors.accentText }]}
                accessibilityRole="header"
              >
                {name}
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
            </View>
          </View>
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
                    { backgroundColor: on ? colors.primary : colors.surfaceMuted },
                  ]}
                >
                  <Icon
                    name={STATUS_ICON[option]}
                    size={16}
                    color={on ? colors.onPrimary : colors.accentText}
                  />
                  <Text
                    style={[styles.label, { color: on ? colors.onPrimary : colors.accentText }]}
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
      {facts.currencies?.length || forTurkey ? (
        <View style={card}>
          <View style={styles.headRow}>
            <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
              {messages.facts.title}
            </Text>
            {lastChecked ? (
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {format(messages.curated.checked, { month: checkedMonth(lastChecked, locale) })}
              </Text>
            ) : null}
          </View>
          <View style={styles.factGrid}>
            {facts.currencies?.length
              ? fact(
                  'payments',
                  messages.facts.currency,
                  <>
                    <Text style={[styles.title, { color: colors.accentText }]}>
                      {facts.currencies.map(currencyName).join(', ')}
                    </Text>
                    {facts.currencies.map(rateLine).filter(Boolean).length ? (
                      <Text style={[styles.small, { color: colors.textMuted }]}>
                        {facts.currencies.map(rateLine).filter(Boolean).join(', ')}
                        {rateDate
                          ? ` · ${format(messages.facts.rateNote, { date: rateDate })}`
                          : ''}
                      </Text>
                    ) : null}
                  </>,
                )
              : null}
            {visa?.summary
              ? fact(
                  'verified-user',
                  messages.facts.visa,
                  <>
                    <Text style={[styles.label, { color: colors.accentText }]}>
                      {visa.summary[locale]}
                    </Text>
                    {visa.link ? link(messages.curated.source, visa.link) : null}
                  </>,
                )
              : forTurkey
                ? fact(
                    'verified-user',
                    messages.facts.visa,
                    <>
                      {isSchengen(code) ? (
                        <Text style={[styles.label, { color: colors.accentText }]}>
                          {messages.facts.schengenVisa}
                        </Text>
                      ) : null}
                      {link(messages.facts.visaCheck, VISA_INFO_URL)}
                    </>,
                  )
                : null}
            {schengen
              ? fact(
                  'bar-chart',
                  format(messages.facts.schengen, { year: schengen.year }),
                  <>
                    <Text style={[styles.label, { color: colors.accentText }]}>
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
              ? fact(
                  'trending-up',
                  messages.facts.cascade,
                  <>
                    <Text style={[styles.label, { color: colors.accentText }]}>
                      {messages.facts.cascadeShort}
                    </Text>
                    {link(messages.curated.source, CASCADE_INFO_URL)}
                  </>,
                )
              : null}
          </View>
        </View>
      ) : null}

      {/* Bilmen gerekenler */}
      {tips.length ? (
        <View style={card}>
          <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
            {messages.curated.tipsTitle}
          </Text>
          {tips.map((tip, i) => {
            const tint = tipTint[i % tipTint.length];
            return (
              <View
                key={`${tip.topic}-${i}`}
                style={[
                  styles.tip,
                  i < tips.length - 1
                    ? {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.border,
                      }
                    : null,
                ]}
              >
                <View style={[styles.tipIcon, { backgroundColor: tint?.background }]}>
                  <Icon
                    name={TIP_ICON[tip.topic]}
                    size={17}
                    color={tint?.color ?? colors.accentText}
                  />
                </View>
                <View style={styles.grow}>
                  <Text style={[styles.label, { color: colors.accentText }]}>
                    {messages.curated.topics[tip.topic]}
                    {tip.passport ? ` · ${messages.curated.forPassport}` : ''}
                  </Text>
                  <Text style={[styles.body, { color: colors.textMuted }]}>{tip.text[locale]}</Text>
                  {tip.link ? link(messages.curated.source, tip.link) : null}
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      <CountryLists code={code} />

      {/* Senin puanların: one filled circle per row, as in the design. */}
      <View style={card}>
        <View style={styles.headRow}>
          <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
            {messages.ratings.title}
          </Text>
          {average !== undefined ? (
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {average.toLocaleString(locale, { maximumFractionDigits: 1 })} / 5
            </Text>
          ) : null}
        </View>
        {community?.length === 0 ? (
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {messages.ratings.communityNone}
          </Text>
        ) : null}
        {beenThere ? (
          <>
            {shownCategories.map((category) => {
              const everyone = communityText(category);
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
                  <View style={styles.grow}>
                    <Text style={[styles.body, { color: colors.accentText }]}>{categoryName}</Text>
                    {everyone ? (
                      <Text style={[styles.small, { color: colors.textMuted }]}>{everyone}</Text>
                    ) : null}
                  </View>
                  {RATING_SCORES.map((score) => {
                    const on = current === score;
                    return (
                      <Pressable
                        key={score}
                        accessibilityRole="button"
                        accessibilityLabel={`${categoryName}: ${format(messages.ratings.score, { score })}`}
                        accessibilityState={{ selected: on }}
                        onPress={() => void tap(code, category, score)}
                        style={[
                          styles.score,
                          { backgroundColor: on ? colors.primary : colors.surfaceMuted },
                        ]}
                      >
                        <Text
                          style={[
                            styles.label,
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
            <Pressable
              accessibilityRole="button"
              onPress={() => setAllRatings((v) => !v)}
              style={styles.more}
            >
              <Text style={[styles.label, { color: colors.accentText }]}>
                {allRatings
                  ? messages.ratings.less
                  : format(messages.ratings.more, {
                      count: RATING_CATEGORIES.length - FIRST_SHOWN,
                    })}
              </Text>
              <Icon
                name={allRatings ? 'expand-less' : 'expand-more'}
                size={16}
                color={colors.accentText}
              />
            </Pressable>
          </>
        ) : (
          <View style={[styles.fact, { backgroundColor: colors.background }]}>
            <Text style={[styles.label, { color: colors.accentText }]}>
              {messages.ratings.locked}
            </Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {messages.ratings.lockedHint}
            </Text>
          </View>
        )}
        {/* Not there yet: everyone's averages alone, only the categories that have one. */}
        {!beenThere
          ? RATING_CATEGORIES.map((category) => {
              const everyone = communityText(category);
              return everyone ? (
                <View key={category} style={styles.ratingRow}>
                  <Text style={[styles.body, styles.grow, { color: colors.accentText }]}>
                    {messages.ratings.categories[category]}
                  </Text>
                  <Text style={[styles.small, { color: colors.textMuted }]}>{everyone}</Text>
                </View>
              ) : null;
            })
          : null}
      </View>

      {/* Anıların, written in trips (2026-12-10): each with its trip, opening it. */}
      {beenThere || countryMemories.length ? (
        <View style={card}>
          <View style={styles.headRow}>
            <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
              {messages.memories.title}
            </Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {messages.memories.fromTrips}
            </Text>
          </View>
          {countryMemories.length ? (
            countryMemories.map((memory) => {
              const trip = tripOfMemory(memory, trips);
              return (
                <Pressable
                  key={memory.id}
                  accessibilityRole={trip ? 'link' : undefined}
                  accessibilityHint={
                    trip ? format(messages.memories.fromTrip, { trip: trip.title }) : undefined
                  }
                  disabled={!trip}
                  onPress={() => trip && router.push(`/trip/${trip.id}`)}
                  style={[styles.memory, { backgroundColor: colors.background }]}
                >
                  <View style={styles.headRow}>
                    <Text
                      style={[styles.label, styles.grow, { color: colors.accentText }]}
                      numberOfLines={1}
                    >
                      {trip?.title ?? memory.places ?? name}
                    </Text>
                    <Text style={[styles.small, { color: colors.textMuted }]}>
                      {memoryWhen(memory.date) ?? ''}
                    </Text>
                  </View>
                  <Text style={[styles.body, { color: colors.textMuted }]} numberOfLines={4}>
                    {memory.text}
                  </Text>
                  {memory.companions?.length ? (
                    <View style={styles.factHead}>
                      <Icon name="group" size={14} color={colors.textMuted} />
                      <Text style={[styles.small, { color: colors.textMuted }]}>
                        {memory.companions.join(', ')}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })
          ) : (
            <Text style={[styles.body, { color: colors.textMuted }]}>
              {messages.memories.emptyTrips}
            </Text>
          )}
        </View>
      ) : null}
      <Stack.Screen options={{ headerShown: false }} />
    </Screen>
  );
}

/** A crash on this screen shows the friendly crash page instead of a red screen. */
export { CrashScreen as ErrorBoundary } from '../../src/CrashScreen';

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    // Sticky: a band of the page colour, so the cards slide under it.
    paddingVertical: 6,
  },
  back: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderRadius: 18,
    paddingHorizontal: 12,
  },
  headerTitle: { flex: 1, textAlign: 'center' },
  side: { width: 64 },
  hero: { borderRadius: 20, overflow: 'hidden' },
  photoWrap: { height: 192 },
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },

  credit: { position: 'absolute', right: 12, bottom: 10, maxWidth: '80%' },
  creditText: { ...nativeTextStyles.labelSm, color: 'rgba(255,255,255,0.9)' },
  heroBody: { padding: 16, gap: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flag: { fontSize: 28, lineHeight: 32 },
  statuses: { flexDirection: 'row', gap: 8 },
  status: {
    flex: 1,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
  },
  card: { borderRadius: 20, padding: 16, gap: 12 },
  headRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  factGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  fact: { flexBasis: '46%', flexGrow: 1, borderRadius: 12, padding: 12, gap: 4 },
  factHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingBottom: 12 },
  tipIcon: {
    width: 32,
    height: 32,
    borderRadius: nativeRadii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  score: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  more: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    minHeight: 32,
  },
  memory: { borderRadius: 12, padding: 14, gap: 6 },
  link: { textDecorationLine: 'underline' },
  grow: { flex: 1 },
  headline: nativeTextStyles.headlineLg,
  title: nativeTextStyles.titleMd,
  body: nativeTextStyles.bodyMd,
  label: { ...nativeTextStyles.labelMd, ...nativeWeight('600') },
  small: nativeTextStyles.labelSm,
});
