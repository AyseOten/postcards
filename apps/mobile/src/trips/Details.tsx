import { useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { formatDateRange } from '@postcards/app';
import {
  getPlaceName,
  type Flight,
  type Postcard,
  type Reservation,
  type Trip,
  type TripStop,
} from '@postcards/core';
import { flightKm, getAirport } from '@postcards/core/airports';
import { airlineOf } from '@postcards/core';
import { getCountryFacts } from '@postcards/core/facts';
import { format } from '@postcards/i18n';
import { nativeRadii, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { photoSource } from '../photos';
import { useTheme } from '../theme';
import { Icon, type IconName } from '../ui/Icon';
import { openSection } from './TripOverview';

const shadow = {
  shadowOpacity: 0.05,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 2 },
  elevation: 1,
} as const;

/** "Cmt 12 Ara": a day with its weekday, short. */
function useDay() {
  const { locale } = useI18n();
  // Weekday first in every language, as in the designs (Turkish puts it last by default).
  return (date?: string) => {
    if (!date) return undefined;
    const at = new Date(`${date}T00:00:00Z`);
    const part = (options: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(at);
    return `${part({ weekday: 'short' })} ${part({ day: 'numeric', month: 'short' })}`;
  };
}

/** The code box: tap to copy, it says "Kopyalandı" for a moment. */
function CodeBox({ label, code }: { label: string; code: string }) {
  const { messages } = useI18n();
  const { colors } = useTheme();
  const [copied, setCopied] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={format(messages.reservations.copyCode, { code })}
      onPress={() =>
        void Clipboard.setStringAsync(code).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1400);
        })
      }
      style={[styles.code, { backgroundColor: colors.background }]}
    >
      <View>
        <Text style={[styles.small, { color: colors.textMuted }]}>{label}</Text>
        <Text style={[styles.title, { color: colors.accentText }]}>
          {copied ? messages.reservations.copied : code}
        </Text>
      </View>
      <Icon name="content-copy" size={18} color={colors.accentText} />
    </Pressable>
  );
}

/**
 * A flight as a boarding pass (the owner's Stitch design, 2026-12-11): a navy band with the
 * airline and the date, the two airports with their times and the distance, terminal and gate,
 * seat, then a perforated edge and the booking code (PNR) to copy. No passenger name and no
 * made-up barcode.
 */
export function FlightDetail({ flight }: { flight: Flight }) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const day = useDay();
  const city = (code: string) => getAirport(code)?.city ?? code;
  const km = flightKm(flight.from, flight.to);
  // The airline from its name or the flight number (TK → Turkish Airlines), with its site.
  const airline = airlineOf(flight);
  const cells = [
    flight.terminal ? [messages.flight.terminal, flight.terminal] : undefined,
    flight.gate ? [messages.flight.gate, flight.gate] : undefined,
    flight.seat ? [messages.flight.seat, flight.seat] : undefined,
    flight.flightNumber ? [messages.trips.flightNumber, flight.flightNumber] : undefined,
  ].filter(Boolean) as [string, string][];
  return (
    <>
      <View
        style={[
          styles.pass,
          shadow,
          { backgroundColor: colors.surface, shadowColor: colors.primary },
        ]}
      >
        <View style={[styles.band, { backgroundColor: colors.primary }]}>
          <View style={styles.bandLeft}>
            <View style={styles.bandIcon}>
              <Icon name="flight-takeoff" size={16} color={colors.onPrimary} />
            </View>
            <View>
              <Text style={[styles.label, { color: colors.onPrimary }]}>
                {flight.airline ??
                  airline?.name ??
                  flight.flightNumber ??
                  messages.trips.boardingPass}
              </Text>
              {flight.flightNumber && (flight.airline ?? airline) ? (
                <Text style={[styles.small, styles.dim, { color: colors.onPrimary }]}>
                  {flight.flightNumber}
                </Text>
              ) : null}
            </View>
          </View>
          <View style={styles.right}>
            <Text style={[styles.small, styles.dim, { color: colors.onPrimary }]}>
              {messages.trips.boardingPass.toLocaleUpperCase(locale)}
            </Text>
            <Text style={[styles.label, { color: colors.onPrimary }]}>
              {formatDateRange(locale, flight.date) ?? ''}
            </Text>
          </View>
        </View>
        <View style={styles.passBody}>
          <View style={styles.route}>
            <View style={styles.grow}>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {city(flight.from).toLocaleUpperCase(locale)}
              </Text>
              <Text style={[styles.code3, { color: colors.accentText }]}>{flight.from}</Text>
              {flight.departTime ? (
                <Text style={[styles.title, { color: colors.accentText }]}>
                  {flight.departTime}
                </Text>
              ) : null}
            </View>
            <View style={styles.middle}>
              {km ? (
                <Text style={[styles.small, { color: colors.textMuted }]}>
                  {format(messages.trips.km, { count: Math.round(km).toLocaleString(locale) })}
                </Text>
              ) : null}
              <View style={styles.dash}>
                <View style={[styles.end, { backgroundColor: theme.status.wishlist.mapStroke }]} />
                <View style={[styles.line, { borderColor: colors.border }]} />
                <Icon name="flight" size={16} color={colors.accentText} />
                <View style={[styles.line, { borderColor: colors.border }]} />
                <View style={[styles.end, { backgroundColor: theme.status.visited.mapStroke }]} />
              </View>
            </View>
            <View style={[styles.grow, styles.right]}>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {city(flight.to).toLocaleUpperCase(locale)}
              </Text>
              <Text style={[styles.code3, { color: colors.accentText }]}>{flight.to}</Text>
              {flight.arriveTime ? (
                <Text style={[styles.title, { color: colors.accentText }]}>
                  {flight.arriveTime}
                </Text>
              ) : null}
            </View>
          </View>
          {cells.length ? (
            <View style={[styles.cells, { backgroundColor: colors.background }]}>
              {cells.map(([label, value]) => (
                <View key={label} style={styles.cell}>
                  <Text style={[styles.small, { color: colors.textMuted }]}>{label}</Text>
                  <Text style={[styles.label, { color: colors.accentText }]}>{value}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
        {/* The perforated edge of a ticket. */}
        <View style={styles.perforation}>
          <View style={[styles.notch, styles.notchLeft, { backgroundColor: colors.background }]} />
          <View style={[styles.tear, { borderColor: colors.border }]} />
          <View style={[styles.notch, styles.notchRight, { backgroundColor: colors.background }]} />
        </View>
        <View style={styles.stub}>
          {flight.pnr ? <CodeBox label={messages.flight.pnrShort} code={flight.pnr} /> : null}
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {[flight.from, flight.to].join(' – ')} · {day(flight.date) ?? ''}
          </Text>
        </View>
      </View>
      {airline ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => void Linking.openURL(airline.url)}
          style={[styles.siteLink, { backgroundColor: colors.surfaceMuted }]}
        >
          <Icon name="open-in-new" size={16} color={colors.accentText} />
          <Text style={[styles.label, { color: colors.accentText }]}>
            {format(messages.flight.airlineSite, { airline: airline.name })}
          </Text>
        </Pressable>
      ) : null}
      <Text style={[styles.small, styles.center, { color: colors.textMuted }]}>
        {messages.trips.flightsPrivate}
      </Text>
    </>
  );
}

/**
 * A stop (design): the country photo, "1. durak", the place and dates with nights, how the
 * traveller came, the stay there, and the memories written there.
 */
export function StopDetail({
  trip,
  stop,
  memories,
  onAddMemory,
}: {
  trip: Trip;
  stop: TripStop;
  memories: readonly Postcard[];
  onAddMemory: () => void;
}) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const day = useDay();
  const index = trip.stops.findIndex((s) => s.id === stop.id);
  const country = getPlaceName(stop.countryCode)?.[locale] ?? stop.countryCode;
  const photo = getCountryFacts(stop.countryCode).photo;
  const nights =
    stop.arrival && stop.departure
      ? Math.round((Date.parse(stop.departure) - Date.parse(stop.arrival)) / 86_400_000)
      : undefined;
  const flightIn = trip.flights.find((f) => f.date && f.date === stop.arrival);
  const stay = (trip.reservations ?? []).find(
    (r) =>
      r.kind === 'hotel' && (r.stopId === stop.id || (r.checkIn && r.checkIn === stop.arrival)),
  );
  const card = [
    styles.card,
    shadow,
    { backgroundColor: colors.surface, shadowColor: colors.primary },
  ];
  return (
    <>
      {photo ? (
        <View style={styles.photoWrap}>
          <Image source={photoSource(photo.url)} style={styles.photo} resizeMode="cover" />
          <Text style={styles.credit} numberOfLines={1}>
            {format(messages.facts.photo, { author: photo.author, licence: photo.licence })}
          </Text>
        </View>
      ) : null}
      <View style={card}>
        <View style={styles.row}>
          <Text
            style={[
              styles.chip,
              {
                backgroundColor: theme.status.visited.chipBackground,
                color: theme.status.visited.chipText,
              },
            ]}
          >
            {format(messages.trips.stopNumber, { n: index + 1 })}
          </Text>
          {nights ? (
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {format(messages.trips.nights, { count: nights })}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.headline, { color: colors.accentText }]} accessibilityRole="header">
          {[stop.place, country].filter(Boolean).join(', ')}
        </Text>
        <Text style={[styles.body, { color: colors.textMuted }]}>
          {[
            stop.arrival || stop.departure
              ? [day(stop.arrival), day(stop.departure)].filter(Boolean).join(' → ')
              : messages.trips.datesNone,
            nights ? format(messages.trips.nights, { count: nights }) : undefined,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        {stop.transport ? (
          <View style={[styles.came, { borderTopColor: colors.border }]}>
            <Icon
              name={
                stop.transport === 'flight'
                  ? 'flight-land'
                  : stop.transport === 'train'
                    ? 'train'
                    : 'directions-car'
              }
              size={16}
              color={theme.status.visited.mapStroke}
            />
            <Text style={[styles.label, { color: colors.accentText }]}>
              {format(messages.trips.arrivedBy, {
                how: messages.trips.transports[stop.transport],
                route: flightIn ? `${flightIn.from} → ${flightIn.to}` : '',
              }).replace(/ · $/, '')}
            </Text>
          </View>
        ) : null}
      </View>

      {stay ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => openSection(trip.id, 'booking', `&item=${stay.id}`)}
          style={[card, styles.stayRow]}
        >
          <View style={[styles.iconBox, { backgroundColor: colors.surfaceMuted }]}>
            <Icon name="hotel" size={20} color={colors.accentText} />
          </View>
          <View style={styles.grow}>
            <Text style={[styles.small, { color: colors.textMuted }]}>{messages.trips.stay}</Text>
            <Text style={[styles.title, { color: colors.accentText }]}>{stay.name}</Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {[
                stay.checkInTime
                  ? `${messages.reservations.checkIn} ${stay.checkInTime}`
                  : undefined,
                stay.checkOutTime
                  ? `${messages.reservations.checkOut} ${stay.checkOutTime}`
                  : undefined,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          <Icon name="chevron-right" size={18} color={colors.textMuted} />
        </Pressable>
      ) : null}

      <View style={card}>
        <View style={styles.row}>
          <Text style={[styles.title, { color: colors.accentText }]}>
            {messages.trips.stopMemories}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onAddMemory}
            style={[styles.smallPrimary, { backgroundColor: colors.primary }]}
          >
            <Icon name="add" size={15} color={colors.onPrimary} />
            <Text style={[styles.label, { color: colors.onPrimary }]}>{messages.memories.add}</Text>
          </Pressable>
        </View>
        {memories.length ? (
          memories.map((m) => (
            <View key={m.id} style={[styles.memory, { backgroundColor: colors.background }]}>
              <Text style={[styles.body, { color: colors.text }]}>{m.text}</Text>
              {m.companions?.length ? (
                <View style={styles.people}>
                  <Icon name="group" size={14} color={colors.textMuted} />
                  <Text style={[styles.small, { color: colors.textMuted }]}>
                    {m.companions.join(', ')}
                  </Text>
                </View>
              ) : null}
            </View>
          ))
        ) : (
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {messages.trips.memoriesHint}
          </Text>
        )}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => openSection(trip.id, 'route')}
        style={[styles.secondary, { backgroundColor: colors.surfaceMuted }]}
      >
        <Icon name="edit" size={16} color={colors.accentText} />
        <Text style={[styles.label, { color: colors.accentText }]}>{messages.trips.editStop}</Text>
      </Pressable>
    </>
  );
}

const KIND_ICON: Record<Reservation['kind'], IconName> = {
  hotel: 'hotel',
  rail: 'train',
  car: 'directions-car',
  activity: 'confirmation-number',
  other: 'confirmation-number',
};

/**
 * A booking (designs: hotel, and train / car / activity): its icon and name, the two days and
 * times, the address with "Haritalarda aç", the code to copy, the free-cancellation strip
 * (coral, or red once passed), and the note.
 */
export function BookingDetail({ booking, today }: { booking: Reservation; today: string }) {
  const { messages } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const day = useDay();
  const t = messages.reservations;
  const hotel = booking.kind === 'hotel';
  const nights =
    hotel && booking.checkIn && booking.checkOut
      ? Math.round((Date.parse(booking.checkOut) - Date.parse(booking.checkIn)) / 86_400_000)
      : undefined;
  const cancelLeft = booking.cancelBy
    ? Math.round((Date.parse(booking.cancelBy) - Date.parse(today)) / 86_400_000)
    : undefined;
  const card = [
    styles.card,
    shadow,
    { backgroundColor: colors.surface, shadowColor: colors.primary },
  ];
  const box = (label: string, date?: string, time?: string) => (
    <View style={[styles.when, { backgroundColor: colors.background }]}>
      <Text style={[styles.small, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.label, { color: colors.accentText }]}>{day(date) ?? '–'}</Text>
      {time ? <Text style={[styles.small, { color: colors.textMuted }]}>{time}</Text> : null}
    </View>
  );
  return (
    <>
      <View style={card}>
        <View style={styles.rowStart}>
          <View style={[styles.iconBig, { backgroundColor: colors.surfaceMuted }]}>
            <Icon name={KIND_ICON[booking.kind]} size={22} color={colors.accentText} />
          </View>
          <View style={styles.grow}>
            <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
              {booking.name}
            </Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {[
                t.kinds[booking.kind],
                nights ? format(messages.trips.nights, { count: nights }) : undefined,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        </View>
        <View style={styles.pair}>
          {box(hotel ? t.checkIn : t.start, booking.checkIn, booking.checkInTime)}
          {booking.checkOut || booking.checkOutTime
            ? box(hotel ? t.checkOut : t.end, booking.checkOut, booking.checkOutTime)
            : null}
        </View>
        {booking.address ? (
          <View style={[styles.address, { borderTopColor: colors.border }]}>
            <Icon name="place" size={16} color={colors.textMuted} />
            <Text style={[styles.body, styles.grow, { color: colors.text }]}>
              {booking.address}
            </Text>
            <Pressable
              accessibilityRole="link"
              onPress={() =>
                void Linking.openURL(
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.address ?? '')}`,
                )
              }
              style={[styles.smallButton, { backgroundColor: colors.surfaceMuted }]}
            >
              <Text style={[styles.small, { color: colors.accentText }]}>{t.openInMaps}</Text>
            </Pressable>
          </View>
        ) : null}
        {booking.confirmation ? (
          <CodeBox label={t.confirmation} code={booking.confirmation} />
        ) : null}
      </View>

      {booking.cancelBy && cancelLeft !== undefined ? (
        <View
          style={[
            styles.strip,
            {
              backgroundColor:
                cancelLeft >= 0 ? theme.status.wishlist.chipBackground : `${colors.dangerText}1A`,
            },
          ]}
        >
          <Icon
            name={cancelLeft >= 0 ? 'event-available' : 'event-busy'}
            size={16}
            color={cancelLeft >= 0 ? colors.accentText : colors.dangerText}
          />
          <Text
            style={[
              styles.label,
              { color: cancelLeft >= 0 ? colors.accentText : colors.dangerText },
            ]}
          >
            {cancelLeft >= 0
              ? `${format(t.cancelBy, { date: day(booking.cancelBy) ?? '' })} · ${format(t.daysLeft, { count: cancelLeft })}`
              : format(t.cancelPassed, { date: day(booking.cancelBy) ?? '' })}
          </Text>
        </View>
      ) : null}

      {booking.note ? (
        <View style={card}>
          <Text style={[styles.small, { color: colors.textMuted }]}>{messages.trips.note}</Text>
          <Text style={[styles.body, { color: colors.text }]}>{booking.note}</Text>
        </View>
      ) : null}

      <Text style={[styles.small, styles.center, { color: colors.textMuted }]}>
        {t.privateNote}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  siteLink: {
    minHeight: 44,
    borderRadius: nativeRadii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  card: { borderRadius: 20, padding: 16, gap: 10 },
  pass: { borderRadius: 20, overflow: 'hidden' },
  band: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  bandLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bandIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  dim: { opacity: 0.8 },
  passBody: { padding: 20, gap: 16 },
  route: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  middle: { alignItems: 'center', gap: 4 },
  dash: { flexDirection: 'row', alignItems: 'center', gap: 4, width: 96 },
  line: { flex: 1, borderTopWidth: 1, borderStyle: 'dashed' },
  end: { width: 6, height: 6, borderRadius: 3 },
  code3: { ...nativeTextStyles.headlineLg, letterSpacing: -0.5 },
  cells: { flexDirection: 'row', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  cell: { flex: 1, gap: 2 },
  perforation: { flexDirection: 'row', alignItems: 'center' },
  notch: { width: 20, height: 20, borderRadius: 10 },
  notchLeft: { marginLeft: -10 },
  notchRight: { marginRight: -10 },
  tear: { flex: 1, borderTopWidth: 2, borderStyle: 'dashed', marginHorizontal: 4 },
  stub: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 16 },
  photoWrap: { height: 200, borderRadius: 20, overflow: 'hidden' },
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  credit: {
    ...nativeTextStyles.labelSm,
    position: 'absolute',
    right: 12,
    bottom: 10,
    color: 'rgba(255,255,255,0.9)',
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rowStart: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chip: {
    ...nativeTextStyles.labelSm,
    borderRadius: nativeRadii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  came: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  stayRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBig: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallPrimary: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  memory: { borderRadius: 16, padding: 12, gap: 6 },
  people: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  secondary: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 10,
  },
  pair: { flexDirection: 'row', gap: 10 },
  when: { flex: 1, borderRadius: 16, padding: 12, gap: 2 },
  address: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  smallButton: { height: 32, borderRadius: 8, paddingHorizontal: 10, justifyContent: 'center' },
  code: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  right: { alignItems: 'flex-end' },
  grow: { flex: 1 },
  center: { textAlign: 'center' },
  headline: nativeTextStyles.headlineSm,
  title: nativeTextStyles.titleMd,
  body: nativeTextStyles.bodyMd,
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
});
