import type { ReactNode } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatDateRange } from '@postcards/app';
import {
  getPlaceName,
  siteUrl,
  tripRoute,
  type CountryCode,
  type Flight,
  type Trip,
  type TripStop,
} from '@postcards/core';
import { cardPhoto, getCountryFacts } from '@postcards/core/facts';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';

/** "7–12 May", or "28 May – 3 Haz" across months. */
function shortRange(locale: string, from?: string, to?: string): string | undefined {
  if (!from) return undefined;
  const at = (day: string) => new Date(`${day}T00:00:00Z`);
  const day = (d: string) => at(d).getUTCDate();
  const month = (d: string) =>
    new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(at(d));
  if (!to || to === from) return `${day(from)} ${month(from)}`;
  if (from.slice(0, 7) === to.slice(0, 7)) return `${day(from)}–${day(to)} ${month(to)}`;
  return `${day(from)} ${month(from)} – ${day(to)} ${month(to)}`;
}

/** The flight that brings the traveller to each stop: the last one before it in the route. */
export function arrivals(trip: Trip): Map<string, Flight> {
  const found = new Map<string, Flight>();
  let last: Flight | undefined;
  for (const entry of tripRoute(trip)) {
    if (entry.kind === 'flight') last = entry.flight;
    else {
      if (last) found.set(entry.stop.id, last);
      last = undefined;
    }
  }
  return found;
}

/**
 * The stops as tabs under the trip's title (the owner's 2026-12-10 design): "1 · Lizbon · 7–12
 * May", the chosen one filled; "+ Durak ekle" at the end.
 */
export function StopTabs({
  trip,
  selected,
  onSelect,
  onAdd,
}: {
  trip: Trip;
  selected: string | undefined;
  onSelect: (id: string) => void;
  onAdd: (() => void) | undefined;
}) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.tabs}
      accessibilityRole="tablist"
      accessibilityLabel={messages.trips.stopsLabel}
    >
      {trip.stops.map((stop, i) => {
        const on = stop.id === selected;
        const label = [
          `${i + 1} · ${stop.place ?? name(stop.countryCode)}`,
          shortRange(locale, stop.arrival, stop.departure),
        ]
          .filter(Boolean)
          .join(' · ');
        return (
          <Pressable
            key={stop.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(stop.id)}
            style={[styles.tab, { backgroundColor: on ? colors.primary : colors.surface }]}
          >
            <Text style={[styles.tabText, { color: on ? colors.onPrimary : colors.textMuted }]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
      {onAdd ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAdd}
          style={[styles.tab, styles.addTab, { borderColor: colors.border }]}
        >
          <Text style={[styles.tabText, { color: colors.accentText }]}>
            + {messages.trips.addStop}
          </Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

/**
 * The chosen stop (the owner's 2026-12-10 design): a wide photo of its country with how the
 * traveller came, its number, name, dates and country, then the memories written there
 * (`children`). The photo is the country page's free photo, credited as its licence asks;
 * the user's own photos come with photo uploads, places' photos with cities.
 */
export function StopCard({
  trip,
  stop,
  index,
  children,
}: {
  trip: Trip;
  stop: TripStop;
  index: number;
  children?: ReactNode;
}) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const photo = getCountryFacts(stop.countryCode).photo;
  const src = photo ? cardPhoto(photo) : undefined;
  const flight = arrivals(trip).get(stop.id);
  const how = flight
    ? `✈ ${flight.from} → ${flight.to}`
    : stop.transport
      ? messages.trips.transports[stop.transport]
      : undefined;
  const nights =
    stop.arrival && stop.departure
      ? Math.round((Date.parse(stop.departure) - Date.parse(stop.arrival)) / 86_400_000)
      : undefined;
  const title = `${index + 1} · ${stop.place ?? name(stop.countryCode)}`;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      {src && photo ? (
        <View style={styles.photoBox}>
          <Image
            source={{ uri: src.startsWith('/') ? siteUrl(src) : src }}
            style={styles.photo}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
            accessible={false}
          />
          {how ? (
            <Text
              style={[styles.badge, { backgroundColor: colors.surface, color: colors.accentText }]}
            >
              {how}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="link"
            onPress={() => void Linking.openURL(photo.page)}
            style={[styles.credit, { backgroundColor: colors.surface }]}
            hitSlop={6}
          >
            <Text style={[styles.creditText, { color: colors.textMuted }]} numberOfLines={1}>
              {format(messages.trips.photoCredit, { author: photo.author, licence: photo.licence })}
            </Text>
          </Pressable>
        </View>
      ) : null}
      <View style={styles.body}>
        <View style={styles.head}>
          <View style={styles.headText}>
            <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
              {title}
            </Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {[
                formatDateRange(locale, stop.arrival, stop.departure),
                nights ? format(messages.trips.nights, { count: nights }) : undefined,
                !src ? how : undefined,
              ]
                .filter(Boolean)
                .join(' · ') || messages.trips.datesNone}
            </Text>
          </View>
          <Text
            style={[styles.chip, { backgroundColor: colors.background, color: colors.textMuted }]}
          >
            {name(stop.countryCode)}
          </Text>
        </View>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { gap: nativeSpacing.sm, paddingVertical: nativeSpacing.xs / 2 },
  tab: {
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    justifyContent: 'center',
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  addTab: { borderWidth: StyleSheet.hairlineWidth, borderStyle: 'dashed' },
  tabText: nativeTextStyles.labelSm,
  card: { borderRadius: nativeRadii.xl, overflow: 'hidden' },
  photoBox: { aspectRatio: 2.4 },
  photo: { width: '100%', height: '100%' },
  badge: {
    ...nativeTextStyles.labelSm,
    position: 'absolute',
    top: nativeSpacing.sm + nativeSpacing.xs,
    start: nativeSpacing.sm + nativeSpacing.xs,
    borderRadius: nativeRadii.full,
    overflow: 'hidden',
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
    paddingVertical: nativeSpacing.xs / 2,
  },
  credit: {
    position: 'absolute',
    bottom: nativeSpacing.xs,
    end: nativeSpacing.xs,
    maxWidth: '70%',
    borderRadius: nativeRadii.sm,
    paddingHorizontal: nativeSpacing.xs,
    opacity: 0.9,
  },
  creditText: { ...nativeTextStyles.labelSm, fontSize: nativeTextStyles.labelSm.fontSize - 2 },
  body: { padding: nativeSpacing.md, gap: nativeSpacing.sm },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: nativeSpacing.sm },
  headText: { flex: 1, gap: nativeSpacing.xs / 2 },
  title: nativeTextStyles.titleMd,
  small: nativeTextStyles.labelSm,
  chip: {
    ...nativeTextStyles.labelSm,
    borderRadius: nativeRadii.full,
    overflow: 'hidden',
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
    paddingVertical: nativeSpacing.xs / 2,
  },
});
