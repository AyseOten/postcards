import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemories, useTrips } from '@postcards/app';
import {
  editTrip,
  localDay,
  memoriesOfTrip,
  tripCountries,
  tripSpan,
  tripStatus,
  type Postcard,
  type Trip,
} from '@postcards/core';
import { getCountryFacts } from '@postcards/core/facts';
import { format } from '@postcards/i18n';
import { nativeSpacing } from '@postcards/tokens';
import { Screen } from '../../../src/Screen';
import { useI18n } from '../../../src/i18n';
import { UndoToast } from '../../../src/map/UndoToast';
import { stores } from '../../../src/repositories';
import { DocumentsCard } from '../../../src/trips/DocumentsCard';
import { MemoriesCard } from '../../../src/trips/MemoriesCard';
import { PrepCard } from '../../../src/trips/PrepCard';
import { ReservationsCard } from '../../../src/trips/ReservationsCard';
import { RouteCard } from '../../../src/trips/RouteCard';
import { SpendingCard } from '../../../src/trips/SpendingCard';
import { TripPlaces } from '../../../src/trips/TripPlaces';
import { WeatherCard } from '../../../src/trips/WeatherCard';
import { CardOnOwnPage } from '../../../src/ui/Card';

export type TripSection =
  'budget' | 'prep' | 'bookings' | 'documents' | 'route' | 'memories' | 'places' | 'weather';

/**
 * One part of a trip on its own page (owner, 2026-12-11: the trip page shows summaries, and
 * Bütçe, Hazırlık, Rezervasyonlar… each open their own page, as in the reference app). The page
 * shows the same card as before, always open, with the same saving and undo.
 */
export default function TripSectionScreen() {
  const { id, s, add, memory } = useLocalSearchParams<{
    id: string;
    s: TripSection;
    add?: string;
    memory?: string;
  }>();
  const { messages } = useI18n();
  const { trips, save } = useTrips(stores.trips, stores.marks);
  const { memories, save: saveMemory, remove: removeMemory } = useMemories(stores.postcards);
  const [undo, setUndo] = useState<{ text: string; run: () => void }>();
  const clearUndo = useCallback(() => setUndo(undefined), []);
  const trip = trips.find((t) => t.id === id);
  if (!trip) return <Screen />;

  const today = localDay(new Date());
  const status = tripStatus(trip, today);
  const change = async (changes: Partial<Trip>) => {
    const result = editTrip(trip, changes, new Date());
    return result.ok ? save(result.trip) : false;
  };
  const undoable = (text: string, run: () => void) =>
    setUndo({
      text,
      run: () => {
        setUndo(undefined);
        run();
      },
    });
  const removeMemoryWithUndo = (postcard: Postcard) =>
    void removeMemory(postcard.id).then((ok) => {
      if (ok) undoable(messages.memories.removed, () => void saveMemory(postcard));
    });

  const titles: Record<TripSection, string> = {
    budget: messages.trips.spending,
    prep: messages.prep.title,
    bookings: messages.reservations.title,
    documents: messages.documents.title,
    route: messages.trips.route,
    memories: messages.trips.memories,
    places: messages.trips.placesTitle,
    weather: messages.weather.title,
  };

  const body = (() => {
    switch (s) {
      case 'budget':
        return (
          <SpendingCard
            expenses={trip.expenses}
            currencies={[
              ...new Set(
                tripCountries(trip).flatMap((code) => getCountryFacts(code).currencies ?? []),
              ),
            ]}
            onChange={(expenses) => change({ expenses })}
            onRemoved={undoable}
          />
        );
      case 'prep':
        return (
          <PrepCard
            items={trip.checklist ?? []}
            otherTrips={trips.filter((t) => t.id !== trip.id)}
            onChange={(checklist) => change({ checklist })}
            onRemoved={(before, item) =>
              undoable(
                format(messages.prep.removed, { item }),
                () => void change({ checklist: before }),
              )
            }
          />
        );
      case 'bookings':
        return (
          <ReservationsCard
            reservations={trip.reservations ?? []}
            stops={trip.stops}
            flights={trip.flights}
            onChange={(reservations) => change({ reservations })}
            onRemoved={(before, name) =>
              undoable(
                format(messages.reservations.removed, { name }),
                () => void change({ reservations: before }),
              )
            }
          />
        );
      case 'documents':
        return <DocumentsCard tripId={trip.id} onRemoved={undoable} />;
      case 'route':
        return (
          <RouteCard
            trip={trip}
            addStop={add === 'stop' ? 1 : 0}
            onChange={change}
            onRemoved={undoable}
          />
        );
      case 'memories':
        return (
          <MemoriesCard
            tripId={trip.id}
            countries={tripCountries(trip)}
            start={tripSpan(trip).start}
            upcoming={status === 'upcoming'}
            memories={memoriesOfTrip(trip, memories, trips)}
            initiallyAdding={memory === 'new'}
            onSave={saveMemory}
            onRemove={removeMemoryWithUndo}
          />
        );
      case 'places':
        return <TripPlaces countries={tripCountries(trip)} />;
      case 'weather':
        return <WeatherCard trip={trip} today={today} />;
      default:
        return null;
    }
  })();

  return (
    <Screen>
      <Stack.Screen options={{ title: s ? titles[s] : trip.title }} />
      <CardOnOwnPage.Provider value>{body}</CardOnOwnPage.Provider>
      {undo ? (
        <View style={styles.toast}>
          <UndoToast message={undo.text} onUndo={undo.run} onDone={clearUndo} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ toast: { marginTop: nativeSpacing.sm } });

/** A crash on this screen shows the friendly crash page instead of a red screen. */
export { CrashScreen as ErrorBoundary } from '../../../src/CrashScreen';
