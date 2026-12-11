import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tripRouteMap } from '@postcards/core/airports';
import type { Trip } from '@postcards/core';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { Button } from '../ui/Button';
import { RouteMap } from './RouteMap';

/** How far the page's sheet comes up over the cover. */
export const COVER_OVERLAP = nativeSpacing.lg;

/**
 * The top of a trip's page (the owner's 2026-12-10 design): the route map across the full width,
 * with a round back button and the trip's ⋯ menu on it. A trip with nothing to place shows "Henüz
 * durak eklenmedi" and "+ Durak ekle" instead.
 */
export function TripCover({
  trip,
  height,
  onAddStop,
}: {
  trip: Trip;
  height: number;
  onAddStop: () => void;
}) {
  const { messages } = useI18n();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const hasMap = Boolean(tripRouteMap(trip));
  return (
    <View style={{ height: height + insets.top, backgroundColor: colors.mapOcean }}>
      {hasMap ? (
        <View style={{ paddingTop: insets.top, backgroundColor: colors.mapOcean }}>
          <RouteMap trip={trip} cover={{ height, overlap: COVER_OVERLAP }} />
        </View>
      ) : (
        <View
          style={[
            styles.empty,
            { paddingTop: insets.top, paddingBottom: COVER_OVERLAP + nativeSpacing.md },
          ]}
        >
          <Text style={[styles.emptyTitle, { color: colors.accentText }]}>
            {messages.trips.noStopsTitle}
          </Text>
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {messages.trips.noStopsText}
          </Text>
          <Button label={`+ ${messages.trips.addStop}`} kind="primary" onPress={onAddStop} />
        </View>
      )}
    </View>
  );
}

/**
 * The round back and ⋯ buttons. Drawn by the page above its scrolling content, so they stay on
 * screen however far down the page is read (2026-12-11: the owner had to scroll back up to leave;
 * the trip page has no tab bar).
 */
export function CoverControls({
  menuLabel,
  onBack,
  onMenu,
}: {
  menuLabel: string;
  onBack: () => void;
  onMenu: () => void;
}) {
  const { messages } = useI18n();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const round = (label: string, glyph: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={[styles.round, { backgroundColor: colors.surface }]}
    >
      <Text style={[styles.glyph, { color: colors.accentText }]} accessible={false}>
        {glyph}
      </Text>
    </Pressable>
  );

  return (
    <View
      style={[styles.controls, { top: insets.top + nativeSpacing.sm }]}
      pointerEvents="box-none"
    >
      {round(messages.trips.backToTrips, '←', onBack)}
      {round(menuLabel, '⋯', onMenu)}
    </View>
  );
}

const styles = StyleSheet.create({
  controls: {
    position: 'absolute',
    start: nativeSpacing.md,
    end: nativeSpacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  round: {
    width: nativeMinTapSize - nativeSpacing.xs,
    height: nativeMinTapSize - nativeSpacing.xs,
    borderRadius: nativeRadii.full,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.95,
    // Seen over the map and over the cards below it.
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  glyph: nativeTextStyles.titleMd,
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: nativeSpacing.sm,
    paddingHorizontal: nativeSpacing.xl,
  },
  emptyTitle: { ...nativeTextStyles.titleMd, textAlign: 'center' },
  emptyText: { ...nativeTextStyles.bodyMd, textAlign: 'center' },
});
