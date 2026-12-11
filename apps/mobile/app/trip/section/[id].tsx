import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemories, useTrips } from '@postcards/app';
import {
  editTrip,
  getPlaceName,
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
import { nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { Screen } from '../../../src/Screen';
import { useI18n } from '../../../src/i18n';
import { UndoToast } from '../../../src/map/UndoToast';
import { stores } from '../../../src/repositories';
import { DocumentsCard } from '../../../src/trips/DocumentsCard';
import { MemoriesCard } from '../../../src/trips/MemoriesCard';
import { PrepCard } from '../../../src/trips/PrepCard';
import { ReservationsCard } from '../../../src/trips/ReservationsCard';
import { RouteCard } from '../../../src/trips/RouteCard';
import { BudgetPage } from '../../../src/trips/BudgetPage';
import { PlacesPage } from '../../../src/trips/PlacesPage';
import { BookingDetail, FlightDetail, StopDetail } from '../../../src/trips/Details';
import { openSection, type TripSection } from '../../../src/trips/TripOverview';
import { showMenu } from '../../../src/ui/ActionMenu';
import { WeatherCard } from '../../../src/trips/WeatherCard';
import { CardOnOwnPage } from '../../../src/ui/Card';
import { Icon } from '../../../src/ui/Icon';
import { useTheme } from '../../../src/theme';

/**
 * One part of a trip on its own page (owner, 2026-12-11: the trip page shows summaries, and
 * Bütçe, Hazırlık, Rezervasyonlar… each open their own page, as in the reference app). The page
 * shows the same card as before, always open, with the same saving and undo.
 */
export default function TripSectionScreen() {
  const { id, s, add, memory, item } = useLocalSearchParams<{
    id: string;
    s: TripSection;
    add?: string;
    memory?: string;
    item?: string;
  }>();
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const { trips, save } = useTrips(stores.trips, stores.marks);
  const { memories, save: saveMemory, remove: removeMemory } = useMemories(stores.postcards);
  const [undo, setUndo] = useState<{ text: string; run: () => void }>();
  const clearUndo = useCallback(() => setUndo(undefined), []);
  const trip = trips.find((t) => t.id === id);
  if (!trip) return <Screen />;

  const today = localDay(new Date());
  const countries = tripCountries(trip);
  /** Where "‹" goes back to: the country's name for a one-country trip, else the trip's title. */
  const back =
    countries.length === 1 && countries[0]
      ? (getPlaceName(countries[0])?.[locale] ?? trip.title)
      : trip.title;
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
    flight: '',
    stop: '',
    booking: '',
  };
  const flight = s === 'flight' ? trip.flights.find((f) => f.id === item) : undefined;
  const stop = s === 'stop' ? trip.stops.find((x) => x.id === item) : undefined;
  const booking =
    s === 'booking' ? (trip.reservations ?? []).find((r) => r.id === item) : undefined;
  const pageTitle = flight
    ? `${flight.from} → ${flight.to}`
    : stop
      ? (stop.place ?? getPlaceName(stop.countryCode)?.[locale] ?? stop.countryCode)
      : booking
        ? booking.name
        : s
          ? titles[s]
          : trip.title;
  /** ⋯ on a flight or a booking (designs): Düzenle opens its list page; Sil asks nothing, undo. */
  const itemMenu =
    flight || booking
      ? () =>
          showMenu(pageTitle, undefined, [
            {
              text: messages.trips.edit,
              onPress: () => openSection(trip.id, flight ? 'route' : 'bookings'),
            },
            {
              text: messages.trips.remove,
              style: 'destructive',
              onPress: () => {
                const before = flight ? trip.flights : (trip.reservations ?? []);
                void change(
                  flight
                    ? { flights: trip.flights.filter((f) => f.id !== flight.id) }
                    : {
                        reservations: (trip.reservations ?? []).filter((r) => r.id !== booking?.id),
                      },
                ).then((ok) => {
                  if (ok) router.back();
                  void before;
                });
              },
            },
            { text: messages.trips.cancel, style: 'cancel' },
          ])
      : undefined;

  const body = (() => {
    switch (s) {
      case 'budget':
        return (
          <BudgetPage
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
        return <PlacesPage countries={tripCountries(trip)} />;
      case 'weather':
        return <WeatherCard trip={trip} today={today} />;
      case 'flight':
        return flight ? <FlightDetail flight={flight} /> : null;
      case 'stop':
        return stop ? (
          <StopDetail
            trip={trip}
            stop={stop}
            memories={memoriesOfTrip(trip, memories, trips).filter(
              (m) =>
                m.countryCode === stop.countryCode &&
                (!m.places || !stop.place || m.places === stop.place),
            )}
            onAddMemory={() => openSection(trip.id, 'memories', '&memory=new')}
          />
        ) : null;
      case 'booking':
        return booking ? <BookingDetail booking={booking} today={today} /> : null;
      default:
        return null;
    }
  })();

  return (
    <Screen stickyHeader>
      {/* The design's sub-page header: "‹ Japonya" as a pill, the page's name in the middle. */}
      <View style={[styles.header, { backgroundColor: colors.background }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={back}
          onPress={() => (router.canGoBack() ? router.back() : router.replace(`/trip/${trip.id}`))}
          style={[styles.back, { backgroundColor: colors.surface, shadowColor: colors.primary }]}
        >
          <Icon name="chevron-left" size={16} color={colors.accentText} />
          <Text style={[styles.backText, { color: colors.accentText }]} numberOfLines={1}>
            {back}
          </Text>
        </Pressable>
        <Text
          style={[styles.title, { color: colors.accentText }]}
          accessibilityRole="header"
          numberOfLines={1}
        >
          {pageTitle}
        </Text>
        {itemMenu ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={format(messages.trips.actions, { item: pageTitle })}
            onPress={itemMenu}
            style={[styles.more, { backgroundColor: colors.surface, shadowColor: colors.primary }]}
          >
            <Icon name="more-horiz" size={18} color={colors.accentText} />
          </Pressable>
        ) : (
          <View style={styles.side} />
        )}
      </View>
      <CardOnOwnPage.Provider value>{body}</CardOnOwnPage.Provider>
      {undo ? (
        <View style={styles.toast}>
          <UndoToast message={undo.text} onUndo={undo.run} onDone={clearUndo} />
        </View>
      ) : null}
      <Stack.Screen options={{ headerShown: false }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  toast: { marginTop: nativeSpacing.sm },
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
    maxWidth: 140,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 18,
    paddingHorizontal: 12,
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  backText: nativeTextStyles.labelMd,
  title: { ...nativeTextStyles.titleMd, flex: 1, textAlign: 'center' },
  side: { width: 36 },
  more: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
});

/** A crash on this screen shows the friendly crash page instead of a red screen. */
export { CrashScreen as ErrorBoundary } from '../../../src/CrashScreen';
