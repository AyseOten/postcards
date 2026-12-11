import { useCallback, useRef, useState, type ComponentRef } from 'react';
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
  tripCountries,
  tripSpan,
  tripCalendarEvents,
  tripStatus,
  type Postcard,
  type Trip,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { tripRouteMap } from '@postcards/core/airports';
import { Screen } from '../../src/Screen';
import { useI18n } from '../../src/i18n';
import { UndoToast } from '../../src/map/UndoToast';
import { stores } from '../../src/repositories';
import { useTheme } from '../../src/theme';
import { MemoriesCard } from '../../src/trips/MemoriesCard';
import { PrepCard } from '../../src/trips/PrepCard';
import { ReservationsCard } from '../../src/trips/ReservationsCard';
import { SpendingCard } from '../../src/trips/SpendingCard';
import { addToCalendar } from '../../src/trips/calendar';
import { RouteMap } from '../../src/trips/RouteMap';
import { StopCard, StopTabs } from '../../src/trips/StopCard';
import { TripPlaces } from '../../src/trips/TripPlaces';
import { COVER_OVERLAP, CoverControls, TripCover } from '../../src/trips/TripCover';
import { showMenu } from '../../src/ui/ActionMenu';
import { DocumentsCard } from '../../src/trips/DocumentsCard';
import { WeatherCard } from '../../src/trips/WeatherCard';
import { getCountryFacts } from '@postcards/core/facts';
import { useMarks } from '@postcards/app';
import { Button } from '../../src/ui/Button';
import { RouteCard } from '../../src/trips/RouteCard';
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
  const coverHeight = Math.max(220, Math.round(windowHeight * 0.4));
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const [routeY, setRouteY] = useState(0);
  const [addStop, setAddStop] = useState(0);
  const [chosenStop, setChosenStop] = useState<string>();
  const [fullMap, setFullMap] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/trips'));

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
  const preparing = status === 'upcoming' || status === 'ongoing';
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
  const removeOne = (postcard: Postcard) =>
    void removeMemory(postcard.id).then((ok) => {
      if (ok)
        setUndo({
          text: messages.memories.removed,
          run: () => {
            setUndo(undefined);
            void saveMemory(postcard);
          },
        });
    });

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
  /** "+ Durak ekle" anywhere: the Rota card opens its stop form, and the page scrolls to it. */
  const askForStop = () => {
    setAddStop((n) => n + 1);
    const sheetTop = coverHeight + insets.top - COVER_OVERLAP;
    page.current?.scrollTo({ y: sheetTop + routeY - nativeSpacing.md, animated: true });
  };
  const selectedIndex = Math.max(
    0,
    trip.stops.findIndex((s) => s.id === chosenStop),
  );
  const stop = trip.stops[selectedIndex];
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
        <TripCover trip={trip} height={coverHeight} onAddStop={askForStop} />
        <View
          style={[styles.sheet, { backgroundColor: colors.background, marginTop: -COVER_OVERLAP }]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <TripHeader
            trip={trip}
            today={today}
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
          {stop ? (
            <>
              <StopTabs
                trip={trip}
                selected={stop.id}
                onSelect={setChosenStop}
                onAdd={askForStop}
              />
              <StopCard key={stop.id} trip={trip} stop={stop} index={selectedIndex}>
                <MemoriesCard
                  embedded
                  tripId={trip.id}
                  countries={[stop.countryCode]}
                  start={tripSpan(trip).start}
                  upcoming={status === 'upcoming'}
                  memories={tripMemories.filter((m) => m.countryCode === stop.countryCode)}
                  initiallyAdding={memory === 'new' && selectedIndex === 0}
                  onSave={saveMemory}
                  onRemove={removeOne}
                />
              </StopCard>
            </>
          ) : (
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
                  onPress={askForStop}
                />
              </View>
            </View>
          )}
          <TripPlaces
            countries={tripCountries(trip)}
            {...(stop ? { country: stop.countryCode } : {})}
          />
          <View onLayout={(event) => setRouteY(event.nativeEvent.layout.y)}>
            <RouteCard
              trip={trip}
              addStop={addStop}
              onChange={change}
              onRemoved={(text, run) =>
                setUndo({
                  text,
                  run: () => {
                    setUndo(undefined);
                    run();
                  },
                })
              }
            />
          </View>
          {preparing ? (
            <>
              <PrepCard
                items={trip.checklist ?? []}
                otherTrips={trips.filter((t) => t.id !== trip.id)}
                onChange={(checklist) => change({ checklist })}
                onRemoved={(before, item) =>
                  setUndo({
                    text: format(messages.prep.removed, { item }),
                    run: () => {
                      setUndo(undefined);
                      void change({ checklist: before });
                    },
                  })
                }
              />
              <ReservationsCard
                reservations={trip.reservations ?? []}
                stops={trip.stops}
                flights={trip.flights}
                onChange={(reservations) => change({ reservations })}
                onRemoved={(before, name) =>
                  setUndo({
                    text: format(messages.reservations.removed, { name }),
                    run: () => {
                      setUndo(undefined);
                      void change({ reservations: before });
                    },
                  })
                }
              />
            </>
          ) : null}
          <SpendingCard
            expenses={trip.expenses}
            currencies={[
              ...new Set(
                tripCountries(trip).flatMap((code) => getCountryFacts(code).currencies ?? []),
              ),
            ]}
            onChange={(expenses) => change({ expenses })}
            onRemoved={(text, run) =>
              setUndo({
                text,
                run: () => {
                  setUndo(undefined);
                  run();
                },
              })
            }
          />
          {preparing ? <WeatherCard trip={trip} today={today} /> : null}
          <DocumentsCard
            tripId={trip.id}
            onRemoved={(text, run) =>
              setUndo({
                text,
                run: () => {
                  setUndo(undefined);
                  run();
                },
              })
            }
          />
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
      {hasMap ? (
        <ViewToggle map={false} onMap={() => setFullMap(true)} bottom={insets.bottom} />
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
    borderTopStartRadius: nativeRadii.xl,
    borderTopEndRadius: nativeRadii.xl,
    paddingHorizontal: nativeSpacing.marginMobile,
    paddingTop: nativeSpacing.sm,
    gap: nativeSpacing.sm + nativeSpacing.xs,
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
