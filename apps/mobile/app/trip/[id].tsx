import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { formatDateRange, useMemories, useTrips } from '@postcards/app';
import {
  countriesToMark,
  editTrip,
  getPlaceName,
  localDay,
  memoriesOfTrip,
  memoriesWrittenIn,
  tripCalendarEvents,
  tripStatus,
  type Trip,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { tripRouteMap } from '@postcards/core/airports';
import { Screen } from '../../src/Screen';
import { useI18n } from '../../src/i18n';
import { FlightForm, StopForm } from '../../src/trips/RouteCard';
import { ReservationForm } from '../../src/trips/ReservationsCard';
import { UndoToast } from '../../src/map/UndoToast';
import { stores } from '../../src/repositories';
import { useTheme } from '../../src/theme';
import { addToCalendar } from '../../src/trips/calendar';
import { RouteMap } from '../../src/trips/RouteMap';
import { CoverControls } from '../../src/trips/TripCover';
import {
  JourneyList,
  OverviewTiles,
  openSection,
  PlacesBridge,
  TripHero,
  WeatherStrip,
} from '../../src/trips/TripOverview';
import { showMenu } from '../../src/ui/ActionMenu';
import { useMarks } from '@postcards/app';
import { Button } from '../../src/ui/Button';
import { TripHeader } from '../../src/trips/TripHeader';

/**
 * A trip on the phone (the owner's 2026-12-10 Stitch design): the route map as a cover with back
 * and ⋯ on it, then a sheet over it with the title, the stops as tabs and the chosen stop's card
 * with its memories, then the collapsible cards (Rota, Hazırlık, Rezervasyonlar, Harcamalar, Hava
 * ve saat, Belgeler). "Harita" shows the map on the whole screen. Opened with ?edit=dates or
 * ?memory=new from a suggestion on Seyahatler.
 */
export default function TripScreen() {
  const { id, edit, memory } = useLocalSearchParams<{
    id: string;
    edit?: string;
    memory?: string;
  }>();
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const { trips, loaded, save, remove } = useTrips(stores.trips, stores.marks);
  const { memories, save: saveMemory, remove: removeMemory } = useMemories(stores.postcards);
  const { marks, setStatus, remove: unmark } = useMarks(stores.marks);
  const [editingDates, setEditingDates] = useState(edit === 'dates');
  const [undo, setUndo] = useState<{ text: string; run: () => void }>();
  const clearUndo = useCallback(() => setUndo(undefined), []);
  const trip = trips.find((t) => t.id === id);
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  // About 40% of the screen, as in the design; never less than a useful map.
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const [fullMap, setFullMap] = useState(false);
  /** A stop or a booking added in a sheet right on this page (owner, 2026-12-11). */
  const [adding, setAdding] = useState<'stop' | 'flight' | 'booking'>();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/trips'));

  // "Anı ekle" from elsewhere (?memory=new) opens the memories page with its form (2026-12-11).
  useEffect(() => {
    if (memory === 'new' && trips.some((t) => t.id === id)) {
      openSection(id, 'memories', '&memory=new');
    }
  }, [memory, id, trips]);
  if (!loaded) return <Screen />;
  if (!trip) {
    return (
      <Screen>
        <View style={[styles.left, { paddingTop: insets.top }]}>
          <Button label={`← ${messages.trips.backToTrips}`} kind="text" onPress={back} />
        </View>
        <Text style={[styles.body, { color: colors.textMuted }]}>{messages.trips.notFound}</Text>
        {undo ? <UndoToast message={undo.text} onUndo={undo.run} onDone={clearUndo} /> : null}
      </Screen>
    );
  }

  const today = localDay(new Date());
  const status = tripStatus(trip, today);
  // Hazırlık and Rezervasyonlar while the trip is ahead or going on, as on the web.
  // A trip that has begun asks to mark its countries "Gittim" on the map, as on the web.
  const toMark = status === 'past' || status === 'ongoing' ? countriesToMark(trip, marks) : [];
  const name = (code: string) => getPlaceName(code)?.[locale] ?? code;
  const change = async (changes: Partial<Trip>) => {
    const result = editTrip(trip, changes, new Date());
    return result.ok ? save(result.trip) : false;
  };

  /** The trip goes with the memories written in it (2026-12-10); undo brings all back. */
  const deleteNow = async () => {
    const written = memoriesWrittenIn(trip, memories);
    if (!(await remove(trip.id))) return;
    for (const m of written) await removeMemory(m.id);
    setUndo({
      text: written.length
        ? format(messages.trips.removedTripWithMemories, {
            title: trip.title,
            count: written.length,
          })
        : format(messages.trips.removedTrip, { title: trip.title }),
      run: () => {
        setUndo(undefined);
        void save(trip).then(async () => {
          for (const m of written) await saveMemory(m);
        });
      },
    });
  };
  const deleteTrip = () => {
    const count = memoriesWrittenIn(trip, memories).length;
    if (!count) return void deleteNow();
    Alert.alert(
      messages.trips.deleteWithMemoriesTitle,
      format(messages.trips.deleteWithMemoriesText, { title: trip.title, count }),
      [
        { text: messages.trips.cancel, style: 'cancel' },
        {
          text: messages.trips.deleteWithMemories,
          style: 'destructive',
          onPress: () => void deleteNow(),
        },
      ],
    );
  };

  const menu = () =>
    showMenu(trip.title, undefined, [
      { text: messages.trips.edit, onPress: () => setEditingDates(true) },
      // As on the web: only a trip with dates can go into a calendar.
      ...(trip.start
        ? [
            {
              text: messages.trips.calendar,
              onPress: () =>
                void addToCalendar(tripCalendarEvents(trip, name)).catch(() =>
                  Alert.alert(messages.trips.calendarFailed),
                ),
            },
          ]
        : []),
      { text: messages.trips.deleteTrip, style: 'destructive', onPress: deleteTrip },
      { text: messages.trips.cancel, style: 'cancel' },
    ]);

  const tripMemories = memoriesOfTrip(trip, memories, trips);
  const hasMap = Boolean(tripRouteMap(trip));

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <ScrollView
        ref={page}
        style={styles.fill}
        contentContainerStyle={{ paddingBottom: insets.bottom + nativeMinTapSize * 2 }}
        keyboardShouldPersistTaps="handled"
      >
        <TripHero trip={trip} today={today} />
        {/* The approved 2026-12-11 layout: summaries here, each part on its own page. */}
        <View style={styles.sheet}>
          <TripHeader
            trip={trip}
            today={today}
            hideIntro
            editingDates={editingDates}
            onEditDates={setEditingDates}
            onSaveDates={(dates) =>
              change({ start: dates.start, end: dates.end }).then((ok) => {
                if (ok) setEditingDates(false);
              })
            }
            onFitDates={(dates) => {
              // Say what changed, with undo (2026-12-10: the warning just vanished).
              const before = { start: trip.start, end: trip.end };
              return change(dates).then((ok) => {
                if (ok)
                  setUndo({
                    text: format(messages.trips.datesUpdated, {
                      range: formatDateRange(locale, dates.start, dates.end) ?? '',
                    }),
                    run: () => {
                      setUndo(undefined);
                      void change(before);
                    },
                  });
              });
            }}
          />
          {toMark.length ? (
            <View style={[styles.mark, { backgroundColor: colors.surface }]}>
              <Text style={[styles.body, { color: colors.text }]}>
                {messages.trips.markTitle} {toMark.map(name).join(', ')}
              </Text>
              <View style={styles.markButton}>
                <Button
                  label={messages.trips.markAction}
                  kind="primary"
                  onPress={() => {
                    const added = toMark;
                    for (const code of added) void setStatus(code, 'visited');
                    // As on the web: "N ülke işaretlendi", and undo removes only these.
                    setUndo({
                      text: format(messages.trips.marked, { count: added.length }),
                      run: () => {
                        setUndo(undefined);
                        for (const code of added) void unmark(code);
                      },
                    });
                  }}
                />
              </View>
            </View>
          ) : null}
          {trip.stops.length === 0 ? (
            <View style={[styles.mark, { backgroundColor: colors.surface }]}>
              <Text style={[styles.title, { color: colors.accentText }]}>
                {messages.trips.firstStopTitle}
              </Text>
              <Text style={[styles.body, { color: colors.textMuted }]}>
                {messages.trips.firstStopText}
              </Text>
              <View style={styles.left}>
                <Button
                  label={messages.trips.firstStopAction}
                  kind="primary"
                  onPress={() => setAdding('stop')}
                />
              </View>
            </View>
          ) : null}
          <WeatherStrip trip={trip} today={today} />
          <OverviewTiles
            trip={trip}
            today={today}
            memories={tripMemories.length}
            memoryPlaces={[...new Set(tripMemories.map((m) => m.places).filter(Boolean))].join(
              ' · ',
            )}
          />
          <JourneyList
            trip={trip}
            {...(hasMap ? { onMap: () => setFullMap(true) } : {})}
            onAddStop={() => setAdding('stop')}
            onAddFlight={() => setAdding('flight')}
            onAddBooking={() => setAdding('booking')}
          />
          <PlacesBridge trip={trip} />
          {undo ? (
            <View style={styles.toast}>
              <UndoToast message={undo.text} onUndo={undo.run} onDone={clearUndo} />
            </View>
          ) : null}
        </View>
      </ScrollView>
      <CoverControls
        menuLabel={format(messages.trips.actions, { item: trip.title })}
        onBack={back}
        onMenu={menu}
      />
      {adding === 'stop' ? (
        <StopForm
          onCancel={() => setAdding(undefined)}
          onSave={(next) => change({ stops: [...trip.stops, next] })}
          onDone={() => setAdding(undefined)}
        />
      ) : adding === 'flight' ? (
        <FlightForm
          onCancel={() => setAdding(undefined)}
          onSave={(next) => change({ flights: [...trip.flights, next] })}
          onDone={() => setAdding(undefined)}
        />
      ) : adding === 'booking' ? (
        <ReservationForm
          title={messages.reservations.add}
          stops={trip.stops}
          onCancel={() => setAdding(undefined)}
          onSave={(next) => change({ reservations: [...(trip.reservations ?? []), next] })}
          onDone={() => setAdding(undefined)}
        />
      ) : null}
      <Modal
        visible={fullMap}
        animationType="fade"
        onRequestClose={() => setFullMap(false)}
        statusBarTranslucent
      >
        <View style={[styles.fill, { backgroundColor: colors.mapOcean, paddingTop: insets.top }]}>
          <RouteMap
            trip={trip}
            cover={{ height: windowHeight - insets.top, overlap: insets.bottom + nativeMinTapSize }}
          />
          <ViewToggle map onList={() => setFullMap(false)} bottom={insets.bottom} />
        </View>
      </Modal>
    </View>
  );
}

/** "Harita | Liste" at the bottom of the trip page (2026-12-10 design). */
function ViewToggle({
  map,
  onMap,
  onList,
  bottom,
}: {
  map: boolean;
  onMap?: () => void;
  onList?: () => void;
  bottom: number;
}) {
  const { messages } = useI18n();
  const { colors } = useTheme();
  const side = (label: string, on: boolean, onPress?: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={on ? undefined : onPress}
      style={[styles.toggleSide, on ? { backgroundColor: colors.primary } : null]}
    >
      <Text style={[styles.toggleText, { color: on ? colors.onPrimary : colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
  return (
    <View
      style={[
        styles.toggle,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          bottom: bottom + nativeSpacing.sm,
        },
      ]}
    >
      {side(messages.trips.mapView, map, onMap)}
      {side(messages.trips.listView, !map, onList)}
    </View>
  );
}

const styles = StyleSheet.create({
  body: nativeTextStyles.bodyMd,
  title: nativeTextStyles.titleMd,
  fill: { flex: 1 },
  left: { flexDirection: 'row' },
  sheet: {
    paddingHorizontal: nativeSpacing.marginMobile,
    paddingTop: nativeSpacing.md,
    gap: 12,
  },
  links: {
    borderRadius: 20,
    paddingHorizontal: nativeSpacing.md,
    paddingVertical: nativeSpacing.xs,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  handle: {
    alignSelf: 'center',
    width: nativeSpacing.xl,
    height: nativeSpacing.xs,
    borderRadius: nativeRadii.full,
  },
  toggle: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    borderRadius: nativeRadii.full,
    padding: nativeSpacing.xs / 2,
    gap: nativeSpacing.xs / 2,
    // Floats over the white cards: an edge and a shadow (2026-12-11: it looked broken).
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  toggleSide: {
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    justifyContent: 'center',
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.md,
  },
  toggleText: nativeTextStyles.labelMd,
  toast: { marginTop: nativeSpacing.sm },
  mark: { borderRadius: nativeRadii.xl, padding: nativeSpacing.md, gap: nativeSpacing.sm },
  markButton: { flexDirection: 'row' },
});

/** A screen that fails to draw shows "Bir şey ters gitti" with "Yeniden dene", not a crash. */
export { CrashScreen as ErrorBoundary } from '../../src/CrashScreen';
