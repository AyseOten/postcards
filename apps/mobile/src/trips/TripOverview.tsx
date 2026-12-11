import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatDateRange, money, tripCountdown } from '@postcards/app';
import {
  forecastDays,
  getPlaceName,
  summarizeForecast,
  totalIn,
  tripCountries,
  tripDays,
  tripSpan,
  tripStatus,
  weatherPlace,
  type Trip,
} from '@postcards/core';
import { getAirport } from '@postcards/core/airports';
import { getCountryFacts } from '@postcards/core/facts';
import { format } from '@postcards/i18n';
import { nativeRadii, nativeTextStyles } from '@postcards/tokens';
import { documents } from '../repositories';
import { useI18n } from '../i18n';
import { useMoney } from '../money';
import { photoSource } from '../photos';
import { useTheme } from '../theme';
import { Icon, type IconName } from '../ui/Icon';
import { loadForecast } from './WeatherCard';

/** Which part of the trip a tile or row opens (app/trip/section/[id]). */
export type TripSection =
  | 'budget'
  | 'prep'
  | 'bookings'
  | 'documents'
  | 'route'
  | 'memories'
  | 'places'
  | 'weather'
  | 'flight'
  | 'stop'
  | 'booking';

export function openSection(tripId: string, section: TripSection, extra = '') {
  router.push(`/trip/section/${tripId}?s=${section}${extra}`);
}

/** The design's soft card shadow (0 2px 12px, navy at 5%). */
const shadow = {
  shadowOpacity: 0.05,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 2 },
  elevation: 1,
} as const;

/**
 * The top of a trip's page, as in the owner's Stitch design (2026-12-11): the first country's
 * photo, navy towards the bottom, with the dates, the title, the places and the countdown chip.
 */
export function TripHero({ trip, today }: { trip: Trip; today: string }) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();
  const code = trip.stops[0]?.countryCode;
  const photo = code ? getCountryFacts(code).photo : undefined;
  const { start, end } = tripSpan(trip);
  const days = tripDays(trip);
  const countdown = tripCountdown(messages, trip, today);
  const past = tripStatus(trip, today) === 'past';
  const dates = [
    formatDateRange(locale, start, end) ?? messages.trips.datesNone,
    days ? format(messages.trips.days, { count: days }) : undefined,
  ]
    .filter(Boolean)
    .join(' · ')
    .toLocaleUpperCase(locale);
  const places = [
    ...new Set(trip.stops.map((s) => s.place ?? getPlaceName(s.countryCode)?.[locale] ?? '')),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={[styles.hero, { height: 228 + insets.top, backgroundColor: colors.primary }]}>
      {photo ? (
        <Image
          source={photoSource(photo.url)}
          // An explicit size: a bundled photo otherwise draws at its own 1600 px (2026-12-11).
          style={styles.heroPhoto}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
      ) : null}
      {/* The design's navy gradient: 25% at the top, 35% in the middle, 90% behind the text. */}
      <LinearGradient
        colors={[`${colors.primary}40`, `${colors.primary}59`, `${colors.primary}E6`]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.heroText}>
        <Text style={styles.heroDates}>{dates}</Text>
        <Text style={styles.heroTitle} accessibilityRole="header">
          {trip.title}
        </Text>
        <View style={styles.heroRow}>
          <Text style={styles.heroPlaces} numberOfLines={1}>
            {places}
          </Text>
          {past || countdown ? (
            <View style={styles.heroChip}>
              {past ? (
                <Icon name="check-circle" size={13} color={theme.status.visited.chipText} />
              ) : (
                <View style={[styles.dot, { backgroundColor: theme.status.wishlist.mapStroke }]} />
              )}
              <Text style={[styles.small, { color: colors.accentText }]}>
                {past ? messages.trips.done : countdown}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

/**
 * A thin strip under the photo (design): the place's weather and local time as a pill, which
 * opens the weather page. One place for now: stops get their own positions with cities.
 */
export function WeatherStrip({ trip, today }: { trip: Trip; today: string }) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const place = useMemo(
    () =>
      weatherPlace(trip, today, locale, (code) => {
        const a = getAirport(code);
        return a && { lat: a.lat, lon: a.lon, city: a.city, countryCode: a.countryCode };
      }),
    [trip, today, locale],
  );
  const days = useMemo(() => forecastDays(trip, today), [trip, today]);
  const [forecast, setForecast] = useState<ReturnType<typeof summarizeForecast>>([]);
  const lat = place?.lat;
  const lon = place?.lon;
  const timeZone = place?.timeZone;
  useEffect(() => {
    if (lat === undefined || lon === undefined || !timeZone || !days.length) return;
    let active = true;
    void loadForecast(lat, lon, new Date()).then((steps) => {
      if (active && steps) setForecast(summarizeForecast(steps, timeZone, days));
    });
    return () => {
      active = false;
    };
  }, [lat, lon, timeZone, days]);
  if (!place) return null;
  const clock = new Intl.DateTimeFormat(locale, {
    timeZone: place.timeZone,
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());
  const weekday = (date: string) => {
    const at = new Date(`${date}T00:00:00Z`);
    return `${new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(at)} ${at.getUTCDate()}`;
  };
  const pill = [
    styles.pill,
    shadow,
    { backgroundColor: colors.surface, shadowColor: colors.primary },
  ];
  const open = () => openSection(trip.id, 'weather');
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.strip}
    >
      {/* The place and its time first, then each day of the trip's forecast (up to 8), sideways. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[messages.weather.title, place.name, clock].join(', ')}
        onPress={open}
        style={pill}
      >
        <Icon name="schedule" size={16} color={theme.status.visited.mapStroke} />
        <Text style={[styles.labelLg, { color: colors.accentText }]}>{place.name}</Text>
        <Text style={[styles.small, { color: colors.textMuted }]}>{clock}</Text>
      </Pressable>
      {forecast.slice(0, 8).map((day) => (
        <Pressable
          key={day.date}
          accessibilityRole="button"
          accessibilityLabel={`${weekday(day.date)}, ${messages.weather.icons[day.icon]}, ${day.high}°/${day.low}°`}
          onPress={open}
          style={pill}
        >
          <Text style={[styles.small, { color: colors.textMuted }]}>{weekday(day.date)}</Text>
          <Icon name={WEATHER_ICON[day.icon] ?? 'cloud'} size={16} color={colors.accentText} />
          <Text style={[styles.labelLg, { color: colors.accentText }]}>
            {day.high}°<Text style={{ color: colors.textMuted }}>/{day.low}°</Text>
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const WEATHER_ICON: Record<string, IconName> = {
  sun: 'wb-sunny',
  partly: 'wb-cloudy',
  cloud: 'cloud',
  fog: 'blur-on',
  rain: 'umbrella',
  snow: 'ac-unit',
  storm: 'thunderstorm',
};

/** A 2×2 tile: icon square, small title, chevron; then a big value and a line. */
function Tile({
  icon,
  tint,
  title,
  value,
  sub,
  below,
  onPress,
}: {
  icon: IconName;
  tint: { background: string; color: string };
  title: string;
  value: string;
  sub?: string;
  below?: ReactNode;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, value, sub].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        shadow,
        {
          backgroundColor: colors.surface,
          shadowColor: colors.primary,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={styles.tileHead}>
        <View style={[styles.iconBox, { backgroundColor: tint.background }]}>
          <Icon name={icon} size={16} color={tint.color} />
        </View>
        <Text style={[styles.labelLg, styles.grow, { color: colors.accentText }]} numberOfLines={1}>
          {title}
        </Text>
        <Icon name="chevron-right" size={16} color={colors.textMuted} />
      </View>
      <View style={styles.tileBody}>
        <Text style={[styles.tileValue, { color: colors.accentText }]} numberOfLines={1}>
          {value}
        </Text>
        {below}
        {sub ? (
          <Text style={[styles.small, { color: colors.textMuted }]} numberOfLines={1}>
            {sub}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

/** Hazırlık, Harcamalar, Anılar and Belgeler, two by two; each opens its own page. */
export function OverviewTiles({
  trip,
  today,
  memories,
  memoryPlaces,
}: {
  trip: Trip;
  today: string;
  memories: number;
  memoryPlaces: string;
}) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { home, rates } = useMoney();
  const [docs, setDocs] = useState<number>();
  useEffect(() => {
    let active = true;
    void documents
      .list(trip.id)
      .then((list) => active && setDocs(list.length))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [trip.id]);
  const { total, missing } = totalIn(trip.expenses, home, rates);
  // Without today's rates (offline), the amounts in their own currencies (2026-12-11: "₺0,00").
  const spent = missing.length
    ? [...new Set(trip.expenses.map((e) => e.currency))]
        .map((currency) =>
          money(
            locale,
            trip.expenses.filter((e) => e.currency === currency).reduce((a, e) => a + e.amount, 0),
            currency,
          ),
        )
        .join(' + ')
    : money(locale, total, home);
  const checklist = trip.checklist ?? [];
  const done = checklist.filter((i) => i.done).length;
  const status = tripStatus(trip, today);
  // Before and during the trip it is the to-do list; afterwards it stays when it has items, to
  // look back at what was packed (owner, 2026-12-11: "neler götürmüşüm diye bakar").
  const preparing = status === 'upcoming' || status === 'ongoing' || checklist.length > 0;
  const neutral = { background: colors.surfaceMuted, color: colors.accentText };
  return (
    <View style={styles.grid}>
      {preparing ? (
        <Tile
          icon="checklist"
          tint={{
            background: theme.status.visited.chipBackground,
            color: theme.status.visited.chipText,
          }}
          title={messages.prep.title}
          value={
            checklist.length
              ? format(messages.prep.progress, { done, total: checklist.length })
              : '0'
          }
          below={
            <View style={[styles.bar, { backgroundColor: colors.surfaceMuted }]}>
              <View
                style={{
                  width: `${checklist.length ? (done / checklist.length) * 100 : 0}%`,
                  backgroundColor: theme.status.visited.mapStroke,
                  borderRadius: nativeRadii.full,
                }}
              />
            </View>
          }
          onPress={() => openSection(trip.id, 'prep')}
        />
      ) : null}
      <Tile
        icon="payments"
        tint={neutral}
        title={messages.trips.spending}
        value={spent}
        sub={messages.trips.spendingPrivateShort}
        onPress={() => openSection(trip.id, 'budget')}
      />
      <Tile
        icon="photo-camera"
        tint={{ background: theme.status.wishlist.chipBackground, color: colors.accentText }}
        title={messages.trips.memories}
        value={format(messages.trips.memoriesCount, { count: memories })}
        {...(memoryPlaces ? { sub: memoryPlaces } : {})}
        onPress={() => openSection(trip.id, 'memories')}
      />
      <Tile
        icon="folder"
        tint={neutral}
        title={messages.documents.title}
        value={docs === undefined ? '–' : String(docs)}
        sub={messages.documents.addShort}
        onPress={() => openSection(trip.id, 'documents')}
      />
    </View>
  );
}

/** One row of "Yolculuk": a round icon or the stop's number, two lines, a chevron. */
function JourneyRow({
  icon,
  badge,
  title,
  sub,
  onPress,
  last,
}: {
  icon?: IconName;
  badge?: string;
  title: string;
  sub?: string;
  onPress: () => void;
  last: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, sub].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        last
          ? null
          : { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
        { opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <View
        style={[styles.rowIcon, { backgroundColor: badge ? colors.primary : colors.background }]}
      >
        {badge ? (
          <Text style={[styles.labelLg, { color: colors.onPrimary }]}>{badge}</Text>
        ) : icon ? (
          <Icon name={icon} size={16} color={colors.accentText} />
        ) : null}
      </View>
      <View style={styles.grow}>
        <Text style={[styles.body, { color: colors.accentText }]} numberOfLines={1}>
          {title}
        </Text>
        {sub ? (
          <Text style={[styles.small, { color: colors.textMuted }]} numberOfLines={1}>
            {sub}
          </Text>
        ) : null}
      </View>
      <Icon name="chevron-right" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

/**
 * "Yolculuk" (design): the flights, stops, hotels and trains in the order they happen, with
 * "Haritada gör", and "Durak ekle" (navy) and "Rezervasyon ekle" under them.
 */
export function JourneyList({
  trip,
  onMap,
  onAddStop,
  onAddFlight,
  onAddBooking,
}: {
  trip: Trip;
  onMap?: () => void;
  /** Opens the add sheet right here instead of going to another page (owner, 2026-12-11). */
  onAddStop?: () => void;
  onAddFlight?: () => void;
  onAddBooking?: () => void;
}) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const range = (a?: string, b?: string) => formatDateRange(locale, a, b);
  const nights = (a?: string, b?: string) =>
    a && b
      ? format(messages.trips.nights, {
          count: Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000),
        })
      : undefined;
  type Item = {
    key: string;
    date: string;
    order: number;
    props: Omit<Parameters<typeof JourneyRow>[0], 'last'>;
  };
  const items: Item[] = [];
  trip.flights.forEach((f, i) =>
    items.push({
      key: f.id,
      date: f.date ?? '9999',
      order: 0,
      props: {
        icon: i === trip.flights.length - 1 && i > 0 ? 'flight-land' : 'flight-takeoff',
        title: `${f.from} → ${f.to}`,
        sub: [range(f.date), f.flightNumber, f.departTime].filter(Boolean).join(' · '),
        onPress: () => openSection(trip.id, 'flight', `&item=${f.id}`),
      },
    }),
  );
  trip.stops.forEach((s, i) =>
    items.push({
      key: s.id,
      date: s.arrival ?? '9999',
      order: 1,
      props: {
        badge: String(i + 1),
        title: s.place ?? getPlaceName(s.countryCode)?.[locale] ?? s.countryCode,
        sub:
          [range(s.arrival, s.departure), nights(s.arrival, s.departure)]
            .filter(Boolean)
            .join(' · ') || messages.trips.datesNone,
        onPress: () => openSection(trip.id, 'stop', `&item=${s.id}`),
      },
    }),
  );
  (trip.reservations ?? []).forEach((r) => {
    const icon: IconName =
      r.kind === 'hotel'
        ? 'hotel'
        : r.kind === 'rail'
          ? 'train'
          : r.kind === 'car'
            ? 'directions-car'
            : 'confirmation-number';
    items.push({
      key: r.id,
      date: r.checkIn ?? '9999',
      order: 2,
      props: {
        icon,
        title: r.name,
        sub: [
          r.kind === 'hotel' ? range(r.checkIn, r.checkOut) : range(r.checkIn),
          r.checkInTime
            ? r.kind === 'hotel'
              ? `${messages.reservations.checkIn} ${r.checkInTime}`
              : r.checkInTime
            : undefined,
        ]
          .filter(Boolean)
          .join(' · '),
        onPress: () => openSection(trip.id, 'booking', `&item=${r.id}`),
      },
    });
  });
  items.sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order);
  return (
    <View
      style={[
        styles.card,
        shadow,
        { backgroundColor: colors.surface, shadowColor: colors.primary },
      ]}
    >
      <View style={styles.cardHead}>
        <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
          {messages.trips.journey}
        </Text>
        {onMap ? (
          <Pressable
            accessibilityRole="button"
            onPress={onMap}
            style={[styles.small32, { backgroundColor: colors.surfaceMuted }]}
          >
            <Icon name="map" size={15} color={colors.accentText} />
            <Text style={[styles.small, { color: colors.accentText }]}>
              {messages.trips.seeOnMap}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <View>
        {items.map((item, i) => (
          <JourneyRow key={item.key} {...item.props} last={i === items.length - 1} />
        ))}
      </View>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={onAddStop ?? (() => openSection(trip.id, 'route', '&add=stop'))}
          style={[styles.button, { backgroundColor: colors.primary }]}
        >
          <Icon name="add" size={16} color={colors.onPrimary} />
          <Text style={[styles.labelLg, { color: colors.onPrimary }]}>
            {messages.trips.addStop}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onAddFlight ?? (() => openSection(trip.id, 'route'))}
          style={[styles.button, { backgroundColor: colors.surfaceMuted }]}
        >
          <Icon name="add" size={16} color={colors.accentText} />
          <Text style={[styles.labelLg, { color: colors.accentText }]}>
            {messages.trips.addFlight}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onAddBooking ?? (() => openSection(trip.id, 'bookings'))}
          style={[styles.button, { backgroundColor: colors.surfaceMuted }]}
        >
          <Icon name="add" size={16} color={colors.accentText} />
          <Text style={[styles.labelLg, { color: colors.accentText }]}>
            {messages.reservations.add}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/**
 * "Yerler & alınacaklar" (design): a bridge to the country's lists, which live on its page in
 * Keşfet; with several countries it opens the trip's list page.
 */
export function PlacesBridge({ trip }: { trip: Trip }) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const countries = tripCountries(trip);
  const only = countries.length === 1 ? countries[0] : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => openSection(trip.id, 'places')}
      style={[
        styles.card,
        styles.bridge,
        shadow,
        { backgroundColor: colors.surface, shadowColor: colors.primary },
      ]}
    >
      <View style={[styles.bridgeIcon, { backgroundColor: colors.background }]}>
        <Icon name="bookmarks" size={18} color={colors.accentText} />
      </View>
      <View style={styles.grow}>
        <Text style={[styles.title, { color: colors.accentText }]}>
          {messages.trips.placesTitle}
        </Text>
        <Text style={[styles.small, { color: colors.textMuted }]}>
          {only
            ? format(messages.trips.placesBridge, {
                country: getPlaceName(only)?.[locale] ?? only,
              })
            : messages.trips.placesHint}
        </Text>
      </View>
      <Icon name="chevron-right" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { justifyContent: 'flex-end', overflow: 'hidden' },
  heroPhoto: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  heroText: { paddingHorizontal: 16, paddingBottom: 16, gap: 6 },
  heroDates: {
    ...nativeTextStyles.labelSm,
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 0.6,
  },
  heroTitle: { ...nativeTextStyles.headlineLg, color: '#FFFFFF' },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heroPlaces: { ...nativeTextStyles.bodyMd, color: 'rgba(255,255,255,0.9)', flex: 1 },
  heroChip: {
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: nativeRadii.full,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  strip: { gap: 8, paddingBottom: 2 },
  pill: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: nativeRadii.full,
    paddingHorizontal: 12,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    width: '48%',
    flexGrow: 1,
    borderRadius: 20,
    padding: 14,
    gap: 8,
    justifyContent: 'space-between',
  },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tileBody: { gap: 4 },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: nativeRadii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileValue: nativeTextStyles.headlineSm,
  bar: { flexDirection: 'row', height: 6, borderRadius: nativeRadii.full, overflow: 'hidden' },
  card: { borderRadius: 20, padding: 16, gap: 12 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: nativeTextStyles.titleMd,
  small32: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: nativeRadii.sm,
    paddingHorizontal: 10,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Three buttons: they wrap to a second line on a narrow phone.
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4 },
  button: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 14,
  },
  bridge: { flexDirection: 'row', alignItems: 'center' },
  bridgeIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: { flex: 1 },
  body: nativeTextStyles.bodyMd,
  labelLg: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
});
