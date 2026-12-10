import { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useMemories, useTrips } from '@postcards/app';
import {
  editTrip,
  localDay,
  memoriesOfTrip,
  memoriesWrittenIn,
  tripCountries,
  tripSpan,
  tripStatus,
  type Postcard,
  type Trip,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { Screen } from '../../src/Screen';
import { useI18n } from '../../src/i18n';
import { UndoToast } from '../../src/map/UndoToast';
import { stores } from '../../src/repositories';
import { useTheme } from '../../src/theme';
import { MemoriesCard } from '../../src/trips/MemoriesCard';
import { PrepCard } from '../../src/trips/PrepCard';
import { ReservationsCard } from '../../src/trips/ReservationsCard';
import { RouteCard } from '../../src/trips/RouteCard';
import { TripHeader } from '../../src/trips/TripHeader';

/**
 * A trip on the phone (Phase 6 spec §8 step 5; the owner's Stitch designs for Tokyo, Maldivler
 * and Lizbon & Porto). Part 1: the header with dates, the route and the memories. Opened with
 * ?edit=dates or ?memory=new from a suggestion on Seyahatler.
 */
export default function TripScreen() {
  const { id, edit, memory } = useLocalSearchParams<{
    id: string;
    edit?: string;
    memory?: string;
  }>();
  const { messages } = useI18n();
  const { colors } = useTheme();
  const { trips, loaded, save, remove } = useTrips(stores.trips, stores.marks);
  const { memories, save: saveMemory, remove: removeMemory } = useMemories(stores.postcards);
  const [editingDates, setEditingDates] = useState(edit === 'dates');
  const [undo, setUndo] = useState<{ text: string; run: () => void }>();
  const clearUndo = useCallback(() => setUndo(undefined), []);
  const trip = trips.find((t) => t.id === id);

  if (!loaded) return <Screen />;
  if (!trip) {
    return (
      <Screen>
        <Text style={[styles.body, { color: colors.textMuted }]}>{messages.trips.notFound}</Text>
        {undo ? <UndoToast message={undo.text} onUndo={undo.run} onDone={clearUndo} /> : null}
      </Screen>
    );
  }

  const today = localDay(new Date());
  const status = tripStatus(trip, today);
  // Hazırlık and Rezervasyonlar while the trip is ahead or going on, as on the web.
  const preparing = status === 'upcoming' || status === 'ongoing';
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

  return (
    <Screen>
      <TripHeader
        trip={trip}
        today={today}
        editingDates={editingDates}
        onEditDates={setEditingDates}
        onSaveDates={(dates) =>
          void change({ start: dates.start, end: dates.end }).then((ok) => {
            if (ok) setEditingDates(false);
          })
        }
        onDelete={deleteTrip}
      />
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
      <RouteCard trip={trip} />
      <MemoriesCard
        tripId={trip.id}
        countries={tripCountries(trip)}
        start={tripSpan(trip).start}
        upcoming={status === 'upcoming'}
        memories={memoriesOfTrip(trip, memories, trips)}
        initiallyAdding={memory === 'new'}
        onSave={saveMemory}
        onRemove={removeOne}
      />
      {undo ? (
        <View style={styles.toast}>
          <UndoToast message={undo.text} onUndo={undo.run} onDone={clearUndo} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: nativeTextStyles.bodyMd,
  toast: { marginTop: nativeSpacing.sm },
});
