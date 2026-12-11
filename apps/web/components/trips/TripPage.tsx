'use client';

import Link from 'next/link';
import { useEffect, useId, useState, type FormEvent } from 'react';
import {
  tripDatesToFit,
  AIRLINE_MAX_LENGTH,
  GATE_MAX_LENGTH,
  PNR_MAX_LENGTH,
  SEAT_MAX_LENGTH,
  BRAND,
  countriesToMark,
  editTrip,
  getPlaceName,
  localDay,
  memoriesOfTrip,
  memoriesWrittenIn,
  newPostcard,
  STOP_PLACE_MAX_LENGTH,
  TRANSPORT_KINDS,
  tripCalendar,
  tripCountries,
  tripDays,
  tripSpan,
  tripRoute,
  tripStatus,
  TRIP_TITLE_MAX_LENGTH,
  type CountryCode,
  type Flight,
  type Postcard,
  type TransportKind,
  type Trip,
  type TripStop,
} from '@postcards/core';
import type {
  DocumentsRepository,
  ListsRepository,
  MarksRepository,
  WeatherRepository,
  PostcardsRepository,
  TripsRepository,
} from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { newId } from '@postcards/app';
import {
  documentsRepository,
  weatherRepository,
  listsRepository,
  marksRepository,
  postcardsRepository,
  tripsRepository,
} from '../../lib/repositories';
import { flightKm, getAirport, tripRouteMap } from '@postcards/core/airports';
import { MemoryForm } from '../explore/MemoriesPanel';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useLists, useMemories } from '@postcards/app';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import { UndoToast } from '../map/UndoToast';
import { useMarks } from '../map/useMarks';
import { AirportPicker } from './AirportPicker';
import { CountryPicker } from './CountryPicker';
import { RouteMap } from './RouteMap';
import { StopCard, StopTabs, type StopPhoto } from './StopCard';
import { TripPlaces } from './TripPlaces';
import { Spending } from './Spending';
import { TripChecklist } from './TripChecklist';
import { TripDocuments } from './TripDocuments';
import { TripWeather } from './TripWeather';
import { TimeField } from '../TimeField';
import { TripReservations } from './TripReservations';
import { RowMenu } from './RowMenu';
import { useCountdown, useDateRange } from './TripsView';
import styles from './Trips.module.css';
import { useTrips } from './useTrips';
import { BusyForm } from '../BusyForm';

interface Undo {
  text: string;
  run: () => void;
}

/**
 * One trip (Phase 3 spec §5.2): title and dates, the stops in order, the "Gittim" offer once it
 * has happened, and the memories from its countries and dates. Changes save at once; removing a
 * stop or the trip can be undone.
 */
/** The airport list spells cities in English; Turkish readers expect the dotted capital İ. */
const TURKISH_CITY: Readonly<Record<string, string>> = { Istanbul: 'İstanbul', Izmir: 'İzmir' };

export function TripPage({
  id,
  currencies = {},
  repository = tripsRepository,
  marks: marksRepo = marksRepository,
  postcards: postcardsRepo = postcardsRepository,
  documents: documentsRepo = documentsRepository,
  weather = weatherRepository,
  lists: listsRepo = listsRepository,
  photos = {},
}: {
  id: string;
  /** Each country's currencies (from the facts, on the server), offered first for spending. */
  currencies?: Readonly<Record<string, readonly string[]>>;
  repository?: TripsRepository;
  marks?: MarksRepository;
  postcards?: PostcardsRepository;
  documents?: DocumentsRepository;
  weather?: WeatherRepository;
  lists?: ListsRepository;
  /** Each country's free photo with its credit, for the stop cards (from the server). */
  photos?: Readonly<Record<string, StopPhoto>>;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const range = useDateRange();
  const countdownOf = useCountdown();
  const { trips, loaded, save, remove, saveFailed } = useTrips(repository);
  const { marks, setStatus, remove: unmark } = useMarks(marksRepo);
  const { memories, save: saveMemory, remove: removeMemory } = useMemories(postcardsRepo);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editing, setEditing] = useState(() => askedFor('edit', 'dates'));
  const [undo, setUndo] = useState<Undo>();
  const [deleted, setDeleted] = useState<Trip>();
  const [chosenStop, setChosenStop] = useState<string>();
  const { lists, save: saveList } = useLists(listsRepo);
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const trip = trips.find((t) => t.id === id);
  const back = `/${locale}/trips`;

  const change = async (changes: Partial<Trip>) => {
    if (!trip) return false;
    const result = editTrip(trip, changes, new Date());
    return result.ok ? save(result.trip) : false;
  };

  /** The dates that would cover the stops and flights, when the trip's own dates miss them. */
  const fit = trip ? tripDatesToFit(trip) : undefined;

  if (!loaded) return <div className={styles.view} />;

  if (!trip) {
    return (
      <div className={styles.view} data-loaded>
        <BackLink href={back} />
        {deleted ? (
          <p className={styles.muted}>
            {format(messages.trips.removedTrip, { title: deleted.title })}
          </p>
        ) : (
          <p className={styles.muted}>{messages.trips.notFound}</p>
        )}
        {undo && (
          <UndoToast
            text={undo.text}
            onDismiss={() => setUndo(undefined)}
            onUndo={() => {
              undo.run();
              setUndo(undefined);
            }}
          />
        )}
      </div>
    );
  }

  const today = localDay(new Date());
  const status = tripStatus(trip, today);
  /** The city of the first flight's airport, for "İstanbul çıkışlı". */
  const departureCity = trip.flights[0] ? getAirport(trip.flights[0].from)?.city : undefined;
  const departure =
    departureCity && locale === 'tr'
      ? (TURKISH_CITY[departureCity] ?? departureCity)
      : departureCity;
  /** Before and during the trip the page also helps getting ready (Phase 3.5 spec §5.1). */
  const preparing = status === 'upcoming' || status === 'ongoing';
  const { start, end } = tripSpan(trip);
  const days = tripDays(trip);
  const countries = tripCountries(trip);
  const toMark = status === 'past' || status === 'ongoing' ? countriesToMark(trip, marks) : [];
  const tripMemories = memoriesOfTrip(trip, memories, trips);

  const route = tripRoute(trip);
  /** Flights after the last stop fly home: a landing plane (Stitch, 2026-12-09). */
  const lastStop = route.map((e) => e.kind).lastIndexOf('stop');
  const countdown = countdownOf(trip, today);

  const moveStop = (index: number, to: number) => {
    const stops = [...trip.stops];
    const [stop] = stops.splice(index, 1);
    if (!stop) return;
    stops.splice(to, 0, stop);
    void change({ stops });
  };

  const downloadCalendar = () => {
    const ics = tripCalendar(trip, { now: new Date(), domain: BRAND.domain, countryName: name });
    if (!ics) return;
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'trip.ics';
    a.click();
    URL.revokeObjectURL(url);
    track({ name: 'ics_downloaded' });
  };

  /** The trip goes, and the memories written in it with it (2026-12-10); undo brings all back. */
  const deleteNow = async () => {
    setConfirmDelete(false);
    const written = memoriesWrittenIn(trip, memories);
    if (!(await remove(trip.id))) return;
    for (const memory of written) await removeMemory(memory.id);
    setDeleted(trip);
    setUndo({
      text: written.length
        ? format(messages.trips.removedTripWithMemories, {
            title: trip.title,
            count: written.length,
          })
        : format(messages.trips.removedTrip, { title: trip.title }),
      run: () => {
        void save(trip).then(async () => {
          for (const memory of written) await saveMemory(memory);
        });
        setDeleted(undefined);
      },
    });
  };
  /** With memories in it, ask first; an empty trip goes at once (undo is there). */
  const deleteTrip = () => {
    if (memoriesWrittenIn(trip, memories).length) setConfirmDelete(true);
    else void deleteNow();
  };

  const removeFlight = (flight: Flight) => {
    const before = trip.flights;
    void change({ flights: before.filter((f) => f.id !== flight.id) }).then((ok) => {
      if (!ok) return;
      setUndo({
        text: format(messages.trips.removedFlight, { route: `${flight.from} → ${flight.to}` }),
        run: () => void change({ flights: before }),
      });
    });
  };

  const removeStop = (stop: TripStop) => {
    const before = trip.stops;
    void change({ stops: before.filter((s) => s.id !== stop.id) }).then((ok) => {
      if (!ok) return;
      setUndo({
        text: format(messages.trips.removedStop, { country: name(stop.countryCode) }),
        run: () => void change({ stops: before }),
      });
    });
  };

  const selectedIndex = Math.max(
    0,
    trip.stops.findIndex((s) => s.id === chosenStop),
  );
  const stop = trip.stops[selectedIndex];

  return (
    <div className={styles.view} data-loaded>
      {/* The header (the owner's 2026-12-10 web design): back, the title with its flags and
          countdown, "7 May – 30 Eyl 2026 · 146 gün · 3 durak", and ⋯ at the end. */}
      <header className={styles.tripTop} aria-labelledby="trip-title">
        <div className={styles.tripTopInfo}>
          <BackLink href={back} />
          {editing ? (
            <TripHeadForm
              trip={trip}
              onCancel={() => setEditing(false)}
              onSave={async (fields) => {
                if (await change(fields)) setEditing(false);
              }}
            />
          ) : (
            <>
              <div className={styles.titleRow}>
                <h1 id="trip-title" className={styles.title}>
                  {trip.title}
                </h1>
                {countries.length > 0 && (
                  <span className={styles.titleFlags}>
                    {countries.map((code) => (
                      <span key={code} className={styles.flagChip} title={name(code)}>
                        <Flag code={code} />
                      </span>
                    ))}
                  </span>
                )}
                {status === 'past' && (
                  <span className={styles.doneChip}>
                    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                      <path d="m4 8.5 2.5 2.5L12 5.5" />
                    </svg>
                    {messages.trips.done}
                  </span>
                )}
                {countdown && (
                  <span className={styles.countdownChip}>
                    <span className={styles.dot} aria-hidden="true" />
                    {countdown}
                  </span>
                )}
              </div>
              <p className={styles.muted}>
                {[
                  range(start, end) ?? messages.trips.datesNone,
                  days ? format(messages.trips.days, { count: days }) : undefined,
                  trip.stops.length
                    ? format(messages.trips.stopsCount, { count: trip.stops.length })
                    : undefined,
                  departure ? format(messages.trips.departsFrom, { city: departure }) : undefined,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {!start && (
                <button type="button" className={styles.ghost} onClick={() => setEditing(true)}>
                  <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                    <path d="M8 3.5v9M3.5 8h9" />
                  </svg>
                  {messages.trips.addDates}
                </button>
              )}
            </>
          )}
          {saveFailed && (
            <p className={styles.error} role="alert">
              {messages.trips.saveFailed}
            </p>
          )}
        </div>
        <RowMenu
          tone="tinted"
          label={format(messages.trips.actions, { item: trip.title })}
          items={[
            { label: messages.trips.edit, onSelect: () => setEditing(true) },
            ...(start ? [{ label: messages.trips.calendar, onSelect: downloadCalendar }] : []),
            { label: messages.trips.deleteTrip, danger: true, onSelect: deleteTrip },
          ]}
        />
      </header>
      {/* Stops or flights outside the trip's own dates (2026-12-09): one thin line across the
          page with the dates that fit and one tap to take them (2026-12-10 feedback). */}
      {fit && (
        <div className={styles.dateWarning} role="status">
          <span className={styles.dateWarningIcon} aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
              <path d="M3.5 10h17M8 3v4M16 3v4M12 13.5v2.5M12 18.5h.01" />
            </svg>
          </span>
          <span className={styles.dateWarningText}>
            <strong>{messages.trips.datesMismatch}</strong>
            {format(messages.trips.datesOutside, {
              range: range(fit.start, fit.end) ?? '',
            })}
          </span>
          <button
            type="button"
            className={styles.dateWarningButton}
            onClick={() => {
              // Say what changed, with undo (2026-12-10: the warning just vanished).
              const before = { start: trip.start, end: trip.end };
              void change({ start: fit.start, end: fit.end }).then(
                (ok) =>
                  ok &&
                  setUndo({
                    text: format(messages.trips.datesUpdated, {
                      range: range(fit.start, fit.end) ?? '',
                    }),
                    run: () => void change(before),
                  }),
              );
            }}
          >
            {messages.trips.datesUpdate}
          </button>
        </div>
      )}

      {toMark.length > 0 && (
        <section className={styles.offer} aria-labelledby="trip-mark">
          <h2 id="trip-mark" className={styles.offerTitle}>
            {messages.trips.markTitle}
          </h2>
          <p className={styles.offerFlags}>
            {toMark.map((code) => (
              <span key={code} className={styles.offerCountry}>
                <span className={styles.flagChip} aria-hidden="true">
                  <Flag code={code} />
                </span>
                {name(code)}
              </span>
            ))}
          </p>
          <button
            type="button"
            className={styles.primary}
            onClick={() => {
              for (const code of toMark) void setStatus(code, 'visited');
              track({ name: 'trip_marked_visited' });
              setUndo({
                text: format(messages.trips.marked, { count: toMark.length }),
                // Only the countries this offer added; nothing else changes.
                run: () => {
                  for (const code of toMark) void unmark(code);
                },
              });
            }}
          >
            {messages.trips.markAction}
          </button>
        </section>
      )}

      {/* Two columns on wide screens (2026-12-10 web design): the map, Hazırlık, Harcamalar and
          Hava ve saat on the start side; the stops, places, route, reservations and documents. */}
      <div className={styles.tripGrid}>
        <aside className={styles.tripAside}>
          <div className={styles.mapCard}>
            {tripRouteMap(trip) ? (
              <RouteMap trip={trip} />
            ) : (
              <div className={styles.mapEmpty}>
                <strong>{messages.trips.noStopsTitle}</strong>
                <span className={styles.muted}>{messages.trips.noStopsText}</span>
              </div>
            )}
            <div className={styles.mapLegend}>
              <span className={styles.legendItems}>
                <span className={styles.legendItem} data-kind="flight">
                  {messages.trips.legendFlight}
                </span>
                <span className={styles.legendItem} data-kind="ground">
                  {messages.trips.legendGround}
                </span>
              </span>
              <span>
                {[
                  `${countries.length} ${messages.trips.summaryCountries.toLocaleLowerCase(locale)}`,
                  format(messages.trips.stopsCount, { count: trip.stops.length }),
                ].join(' · ')}
              </span>
            </div>
          </div>
          {preparing && (
            <TripChecklist
              items={trip.checklist ?? []}
              otherTrips={trips.filter((t) => t.id !== trip.id)}
              onChange={(checklist) => change({ checklist })}
              onRemoved={(before, text) =>
                setUndo({ text, run: () => void change({ checklist: before }) })
              }
            />
          )}
          <Spending
            expenses={trip.expenses}
            currencies={[...new Set(countries.flatMap((code) => currencies[code] ?? []))]}
            onChange={(expenses) => change({ expenses })}
            onRemoved={(_, before) =>
              setUndo({
                text: messages.trips.removedExpense,
                run: () => void change({ expenses: before }),
              })
            }
          />
          {preparing && <TripWeather trip={trip} today={today} repository={weather} />}
        </aside>

        <div className={styles.tripMain}>
          <StopTabs trip={trip} selected={stop?.id} onSelect={setChosenStop}>
            <AddStop onAdd={(next) => change({ stops: [...trip.stops, next] })} />
            <AddFlight
              onAdd={async (flight) => {
                const ok = await change({ flights: [...trip.flights, flight] });
                if (ok) track({ name: 'flight_added' });
                return ok;
              }}
            />
          </StopTabs>
          {stop ? (
            <StopCard
              key={stop.id}
              trip={trip}
              stop={stop}
              index={selectedIndex}
              photo={photos[stop.countryCode]}
              menu={[
                {
                  label: messages.trips.up,
                  disabled: selectedIndex === 0,
                  onSelect: () => moveStop(selectedIndex, selectedIndex - 1),
                },
                {
                  label: messages.trips.down,
                  disabled: selectedIndex === trip.stops.length - 1,
                  onSelect: () => moveStop(selectedIndex, selectedIndex + 1),
                },
                { label: messages.trips.remove, danger: true, onSelect: () => removeStop(stop) },
              ]}
            >
              <TripMemories
                embedded
                countries={[stop.countryCode]}
                start={start}
                upcoming={status === 'upcoming'}
                tripId={trip.id}
                memories={tripMemories.filter((m) => m.countryCode === stop.countryCode)}
                onSave={saveMemory}
              />
            </StopCard>
          ) : (
            <section className={styles.card2} aria-labelledby="trip-first-stop">
              <h2 id="trip-first-stop" className={styles.sectionTitle}>
                {messages.trips.firstStopTitle}
              </h2>
              <p className={styles.muted}>{messages.trips.firstStopText}</p>
            </section>
          )}
          <TripPlaces
            lists={lists}
            countries={countries}
            {...(stop ? { country: stop.countryCode } : {})}
            onSave={saveList}
          />
          {/* The whole route, to edit, reorder and remove stops and flights. Open on the web,
              where there is room; a card that opens on the phone. */}
          <section className={styles.card2} aria-labelledby="trip-route">
            <div className={styles.sectionHead}>
              <h2 id="trip-route" className={styles.sectionTitle}>
                {messages.trips.route}
              </h2>
              {route.length > 0 && (
                <span className={styles.sectionMeta}>
                  {[
                    trip.stops.length
                      ? format(messages.trips.stopsCount, { count: trip.stops.length })
                      : undefined,
                    trip.flights.length
                      ? format(messages.trips.flightsCount, { count: trip.flights.length })
                      : undefined,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              )}
            </div>
            {route.length === 0 ? (
              <p className={styles.muted}>{messages.trips.noRoute}</p>
            ) : (
              <ol className={styles.route}>
                {route.map((entry, at) =>
                  entry.kind === 'stop' ? (
                    <StopRow
                      key={entry.stop.id}
                      stop={entry.stop}
                      index={entry.index}
                      last={entry.index === trip.stops.length - 1}
                      onSave={(next) =>
                        change({
                          stops: trip.stops.map((s) => (s.id === entry.stop.id ? next : s)),
                        })
                      }
                      onMove={(to) => moveStop(entry.index, to)}
                      onRemove={() => removeStop(entry.stop)}
                    />
                  ) : (
                    <FlightRow
                      key={entry.flight.id}
                      flight={entry.flight}
                      landing={at > lastStop && lastStop >= 0}
                      onSave={(next) =>
                        change({
                          flights: trip.flights.map((f) => (f.id === next.id ? next : f)),
                        })
                      }
                      onRemove={() => removeFlight(entry.flight)}
                    />
                  ),
                )}
              </ol>
            )}
          </section>
          {preparing && (
            <TripReservations
              reservations={trip.reservations ?? []}
              stops={trip.stops}
              flights={trip.flights}
              today={today}
              onChange={(reservations) => change({ reservations })}
              onRemoved={(before, text) =>
                setUndo({ text, run: () => void change({ reservations: before }) })
              }
            />
          )}
          <TripDocuments
            tripId={trip.id}
            repository={documentsRepo}
            hideWhenEmpty={!preparing}
            onRemoved={(text, undo) => setUndo({ text, run: () => void undo() })}
          />
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={messages.trips.deleteWithMemoriesTitle}
        text={format(messages.trips.deleteWithMemoriesText, {
          title: trip.title,
          count: memoriesWrittenIn(trip, memories).length,
        })}
        confirm={messages.trips.deleteWithMemories}
        cancel={messages.trips.cancel}
        onConfirm={() => void deleteNow()}
        onClose={() => setConfirmDelete(false)}
      />
      {undo && (
        <UndoToast
          text={undo.text}
          onDismiss={() => setUndo(undefined)}
          onUndo={() => {
            undo.run();
            setUndo(undefined);
          }}
        />
      )}
    </div>
  );
}

/**
 * "Anılar" on a trip (2026-12-08 design): the memories from its countries and dates as a journal,
 * oldest first, and "Anı ekle" with the trip's month already filled in. Before the trip starts it
 * only says what will collect here.
 */
/**
 * What the page was opened for: ?memory=new ("Anı ekle" on a country page or a suggestion) or
 * ?edit=dates ("Tarih ekle" on a suggestion, 2026-12-10). Read at first render; the trip comes
 * from the device, so these parts never render on the server.
 */
function askedFor(param: 'memory' | 'edit', value: string): boolean {
  return (
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get(param) === value
  );
}
const askedForMemory = () => askedFor('memory', 'new');

function TripMemories({
  tripId,
  countries,
  start,
  upcoming,
  memories,
  onSave,
  embedded = false,
}: {
  /** Inside a stop's card (2026-12-10 design): "Bu duraktaki anılar", no card of its own. */
  embedded?: boolean;
  /** New memories are written in this trip (2026-12-10). */
  tripId: string;
  countries: readonly CountryCode[];
  start?: string;
  upcoming: boolean;
  memories: readonly Postcard[];
  onSave: (postcard: Postcard) => Promise<boolean>;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const id = useId();
  const [adding, setAdding] = useState(() => !upcoming && countries.length > 0 && askedForMemory());
  const [country, setCountry] = useState<CountryCode | undefined>(countries[0]);
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const when = (date: string | undefined) =>
    date && date.length >= 7
      ? new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
          new Date(`${date.slice(0, 7)}-01T00:00:00Z`),
        )
      : date;
  // Undated trips too: memories are written in trips, and every marked country has one
  // (2026-12-10). An upcoming trip has nothing to remember yet.
  const canAdd = Boolean(!upcoming && countries.length > 0);
  // "Anı ekle" on a country page opens this page with ?memory=new: the form starts open (set at
  // first render; the trip comes from the device, so this part is never rendered on the server).
  useEffect(() => {
    if (adding && askedForMemory()) {
      document.getElementById('trip-memories')?.scrollIntoView?.({ block: 'start' });
    }
    // Only once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const chosen = country && countries.includes(country) ? country : countries[0];

  return (
    <section
      className={embedded ? styles.stopMemories : `${styles.card2} ${styles.memoriesCard}`}
      aria-labelledby={`trip-memories${embedded ? '-stop' : ''}`}
    >
      <div className={styles.sectionHead}>
        <div className={styles.sectionHeadText}>
          <h2 id={`trip-memories${embedded ? '-stop' : ''}`} className={styles.sectionTitle}>
            {embedded ? messages.trips.stopMemories : messages.trips.memories}
          </h2>
          <p className={styles.sectionMeta}>
            {memories.length
              ? `${format(messages.trips.memoriesCount, { count: memories.length })} · ${messages.trips.memoriesHint}`
              : messages.trips.memoriesHint}
          </p>
        </div>
        {canAdd && !adding && (
          <button type="button" className={styles.primary} onClick={() => setAdding(true)}>
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M8 3.5v9M3.5 8h9" />
            </svg>
            {messages.memories.add}
          </button>
        )}
      </div>

      {adding && chosen && (
        <div className={styles.memoryAdd}>
          {countries.length > 1 && (
            <label className={styles.field} htmlFor={`${id}-country`}>
              <span className={styles.label}>{messages.trips.memoryCountry}</span>
              <select
                id={`${id}-country`}
                className={styles.input}
                value={chosen}
                onChange={(event) => setCountry(event.target.value as CountryCode)}
              >
                {countries.map((code) => (
                  <option key={code} value={code}>
                    {name(code)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <MemoryForm
            title={messages.memories.formTitle}
            initial={{ text: '', ...(start ? { date: start.slice(0, 7) } : {}) }}
            onCancel={() => setAdding(false)}
            onSubmit={async (input) => {
              const result = newPostcard(newId(), chosen, input, new Date(), tripId);
              if (!result.ok) return result.errors;
              if (!(await onSave(result.postcard))) return [];
              track({ name: 'memory_added' });
              setAdding(false);
              return undefined;
            }}
          />
        </div>
      )}

      {memories.length > 0 ? (
        <ol className={styles.journal}>
          {[...memories].reverse().map((memory) => (
            <li key={memory.id}>
              <Link
                href={`/${locale}/explore/${memory.countryCode.toLowerCase()}#memories`}
                className={styles.journalEntry}
              >
                <span className={styles.memoryText}>{memory.text}</span>
                <span className={styles.journalFoot}>
                  <span className={styles.journalMeta}>
                    {[when(memory.date), memory.places ?? name(memory.countryCode)]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  {memory.companions?.length ? (
                    <span className={styles.peopleChip}>
                      {format(messages.trips.withPeople, { people: memory.companions.join(', ') })}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        !adding &&
        (start ? (
          <div className={styles.memoriesEmpty}>
            <span className={styles.photoPlaceholder} aria-hidden="true">
              <svg viewBox="0 0 24 24" focusable="false">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <circle cx="9" cy="10" r="1.6" />
                <path d="m21 16-5-5-8 8" />
              </svg>
            </span>
            <span className={styles.memoriesEmptyText}>
              <span className={styles.emptyTitle}>
                {upcoming ? messages.trips.memoriesUpcoming : messages.trips.memoriesInvite}
              </span>
              <span className={styles.muted}>
                {upcoming ? messages.trips.memoriesUpcomingText : messages.trips.memoriesInviteText}
              </span>
            </span>
          </div>
        ) : (
          <p className={styles.muted}>{messages.trips.memoriesEmpty}</p>
        ))
      )}
    </section>
  );
}

function BackLink({ href }: { href: string }) {
  const messages = useMessages();
  return (
    <Link href={href} className={styles.back}>
      <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">
        <path
          d="M15 5l-7 7 7 7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {messages.trips.back}
    </Link>
  );
}

function TripHeadForm({
  trip,
  onSave,
  onCancel,
}: {
  trip: Trip;
  onSave: (fields: { title: string; start?: string; end?: string }) => Promise<void>;
  onCancel: () => void;
}) {
  const messages = useMessages();
  const [title, setTitle] = useState(trip.title);
  const [start, setStart] = useState(trip.start ?? '');
  const [end, setEnd] = useState(trip.end ?? '');
  const endBeforeStart = Boolean(start && end && end < start);
  return (
    <BusyForm
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        // Blank dates are cleared: undefined values are dropped by editTrip.
        return onSave({ title, start: start || undefined, end: end || undefined });
      }}
      onKeyDown={(event) => event.key === 'Escape' && onCancel()}
    >
      <div className={styles.fields}>
        <label className={styles.field}>
          <span className={styles.label}>{messages.trips.name}</span>
          <input
            className={styles.input}
            value={title}
            maxLength={TRIP_TITLE_MAX_LENGTH}
            // The form replaces the header the user chose to edit.
            autoFocus
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>{messages.trips.start}</span>
          <input
            type="date"
            className={styles.input}
            value={start}
            onChange={(event) => setStart(event.target.value)}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>{messages.trips.end}</span>
          <input
            type="date"
            className={styles.input}
            value={end}
            min={start || undefined}
            aria-invalid={endBeforeStart || undefined}
            onChange={(event) => setEnd(event.target.value)}
          />
        </label>
      </div>
      {endBeforeStart && (
        <p className={styles.error} role="alert">
          {messages.trips.endBeforeStart}
        </p>
      )}
      <div className={styles.buttons}>
        <button type="button" className={styles.secondary} onClick={onCancel}>
          {messages.trips.cancel}
        </button>
        <button type="submit" className={styles.primary} disabled={endBeforeStart || !title.trim()}>
          {messages.trips.save}
        </button>
      </div>
    </BusyForm>
  );
}

function StopRow({
  stop,
  index,
  last,
  onSave,
  onMove,
  onRemove,
}: {
  stop: TripStop;
  index: number;
  last: boolean;
  onSave: (stop: TripStop) => Promise<boolean>;
  onMove: (to: number) => void;
  onRemove: () => void;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const range = useDateRange();
  const [editing, setEditing] = useState(false);
  const country = getPlaceName(stop.countryCode)?.[locale] ?? stop.countryCode;

  if (editing) {
    return (
      <li className={styles.routeForm}>
        <StopForm
          initial={stop}
          onCancel={() => setEditing(false)}
          onSubmit={async (next) => {
            if (await onSave(next)) setEditing(false);
            return true;
          }}
        />
      </li>
    );
  }

  return (
    <li className={styles.routeItem}>
      <span className={styles.stopNumber} aria-hidden="true">
        {index + 1}
      </span>
      <span className={styles.stopText}>
        {/* "Tokyo" with "21–23 Ara 2026 · Uçak" under it (Stitch, 2026-12-09); the country
            when no place was typed. */}
        <span className={styles.stopName}>{stop.place || country}</span>
        <span className={styles.stopMeta}>
          {[
            range(stop.arrival, stop.departure),
            stop.transport ? messages.trips.transports[stop.transport] : undefined,
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </span>
      <RowMenu
        label={format(messages.trips.actions, { item: country })}
        items={[
          { label: messages.trips.edit, onSelect: () => setEditing(true) },
          { label: messages.trips.up, disabled: index === 0, onSelect: () => onMove(index - 1) },
          { label: messages.trips.down, disabled: last, onSelect: () => onMove(index + 1) },
          { label: messages.trips.remove, danger: true, onSelect: onRemove },
        ]}
      />
    </li>
  );
}

function AddStop({ onAdd }: { onAdd: (stop: TripStop) => Promise<boolean> }) {
  const messages = useMessages();
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" className={styles.secondary} onClick={() => setOpen(true)}>
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M8 3.5v9M3.5 8h9" />
        </svg>
        {messages.trips.addStop}
      </button>
    );
  }
  return (
    <StopForm
      onCancel={() => setOpen(false)}
      onSubmit={async (stop) => {
        const ok = await onAdd(stop);
        // Close once saved (2026-12-08): an empty form left open looked as if nothing was saved.
        // The new stop shows in the list; "Durak ekle" opens a form for the next one.
        if (ok) setOpen(false);
        return ok;
      }}
    />
  );
}

function StopForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial?: TripStop;
  onSubmit: (stop: TripStop) => Promise<boolean>;
  onCancel: () => void;
}) {
  const messages = useMessages();
  const id = useId();
  const [country, setCountry] = useState<CountryCode | undefined>(initial?.countryCode);
  const [place, setPlace] = useState(initial?.place ?? '');
  const [arrival, setArrival] = useState(initial?.arrival ?? '');
  const [departure, setDeparture] = useState(initial?.departure ?? '');
  const [transport, setTransport] = useState<TransportKind | ''>(initial?.transport ?? '');
  const endBeforeStart = Boolean(arrival && departure && departure < arrival);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!country) return;
    await onSubmit({
      id: initial?.id ?? newId(),
      countryCode: country,
      ...(place.trim() ? { place: place.trim() } : {}),
      ...(arrival ? { arrival } : {}),
      ...(departure ? { departure } : {}),
      ...(transport ? { transport } : {}),
    });
  }

  return (
    <BusyForm
      className={styles.form}
      aria-label={messages.trips.addStop}
      onSubmit={submit}
      onKeyDown={(event) => event.key === 'Escape' && onCancel()}
    >
      <div className={styles.fields}>
        <CountryPicker
          label={messages.trips.country}
          placeholder={messages.trips.countryPlaceholder}
          {...(initial ? { value: initial.countryCode } : {})}
          onPick={setCountry}
        />
        <label className={styles.field}>
          <span className={styles.label}>{messages.trips.place}</span>
          <input
            className={styles.input}
            value={place}
            maxLength={STOP_PLACE_MAX_LENGTH}
            placeholder={messages.trips.placePlaceholder}
            onChange={(event) => setPlace(event.target.value)}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>{messages.trips.arrival}</span>
          <input
            type="date"
            className={styles.input}
            value={arrival}
            onChange={(event) => setArrival(event.target.value)}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>{messages.trips.departure}</span>
          <input
            type="date"
            className={styles.input}
            value={departure}
            min={arrival || undefined}
            aria-invalid={endBeforeStart || undefined}
            onChange={(event) => setDeparture(event.target.value)}
          />
        </label>
        <label className={styles.field} htmlFor={`${id}-transport`}>
          <span className={styles.label}>{messages.trips.transport}</span>
          <select
            id={`${id}-transport`}
            className={styles.input}
            value={transport}
            onChange={(event) => setTransport(event.target.value as TransportKind | '')}
          >
            <option value="">{messages.trips.transportNone}</option>
            {TRANSPORT_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {messages.trips.transports[kind]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {endBeforeStart && (
        <p className={styles.error} role="alert">
          {messages.trips.endBeforeStart}
        </p>
      )}
      <div className={styles.buttons}>
        <button type="button" className={styles.secondary} onClick={onCancel}>
          {messages.trips.cancel}
        </button>
        <button type="submit" className={styles.primary} disabled={!country || endBeforeStart}>
          {messages.trips.save}
        </button>
      </div>
    </BusyForm>
  );
}

/** A flight number the core keeps: letters and digits, spaces dropped (else the flight is lost). */
function cleanFlightNumber(value: string): string | null {
  const number = value.toUpperCase().replace(/\s/g, '');
  return number === '' || /^[A-Z0-9]{1,8}$/.test(number) ? number : null;
}

/** "TK293" → "TK 293", as printed on tickets. */
const spacedNumber = (number?: string) => number?.replace(/^([A-Z]+)(\d)/, '$1 $2');

function FlightRow({
  flight,
  landing = false,
  onSave,
  onRemove,
}: {
  flight: Flight;
  landing?: boolean;
  onSave: (flight: Flight) => Promise<boolean>;
  onRemove: () => void;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const range = useDateRange();
  const [editing, setEditing] = useState(false);
  const km = flightKm(flight.from, flight.to);
  const route = `${flight.from} → ${flight.to}`;
  const t = messages.flight;
  const times =
    flight.departTime || flight.arriveTime
      ? `${flight.departTime ?? '–'} → ${flight.arriveTime ?? '–'}`
      : undefined;
  const details = [
    flight.airline,
    times,
    flight.terminal && format(t.terminalShort, { value: flight.terminal }),
    flight.gate && format(t.gateShort, { value: flight.gate }),
    flight.seat && `${t.seat} ${flight.seat}`,
    flight.pnr && `${t.pnrShort} ${flight.pnr}`,
  ].filter(Boolean);
  return (
    <li className={styles.routeItem} data-editing={editing || undefined}>
      <span className={styles.flightIcon} aria-hidden="true">
        {/* Taking off, or landing on the way home (Stitch, 2026-12-09). */}
        <svg viewBox="0 0 24 24" focusable="false">
          {landing ? (
            <path d="M3 21h18M5.5 13.2l1.4-3.6 1.6.4.9 2.9 4 1.1-.9-6.7 2.1.6 3.4 7 3.3.9a1.4 1.4 0 0 1-.7 2.7L5.5 15.2z" />
          ) : (
            <path d="M3 21h18M4.5 14.6 3 10.8l1.5-.4 2.4 1.9 3.9-1.1L7.5 5l2.1-.6 5.4 5.5 3.3-.9a1.4 1.4 0 0 1 .7 2.7L5.9 15.5z" />
          )}
        </svg>
      </span>
      <span className={styles.stopText}>
        <span className={styles.flightRoute}>
          {[route, range(flight.date), spacedNumber(flight.flightNumber)]
            .filter(Boolean)
            .join(' · ')}
        </span>
        {details.length > 0 && <span className={styles.stopMeta}>{details.join(' · ')}</span>}
        {km !== undefined && (
          <span className={styles.stopMeta}>
            {format(messages.trips.km, { count: km.toLocaleString(locale) })}
          </span>
        )}
      </span>
      <RowMenu
        label={format(messages.trips.actions, { item: route })}
        items={[
          { label: t.details, onSelect: () => setEditing(true) },
          { label: messages.trips.remove, danger: true, onSelect: onRemove },
        ]}
      />
      {editing && (
        <FlightDetails
          flight={flight}
          onCancel={() => setEditing(false)}
          onSave={async (next) => {
            const ok = await onSave(next);
            if (ok) setEditing(false);
            return ok;
          }}
        />
      )}
    </li>
  );
}

/** "Ayrıntılar" (Phase 3.5 spec §5.6): typed in by hand; no live flight status. */
function FlightDetails({
  flight,
  onSave,
  onCancel,
}: {
  flight: Flight;
  onSave: (flight: Flight) => Promise<boolean>;
  onCancel: () => void;
}) {
  const messages = useMessages();
  const t = messages.flight;
  const [number, setNumber] = useState(flight.flightNumber ?? '');
  const [airline, setAirline] = useState(flight.airline ?? '');
  const [departTime, setDepartTime] = useState(flight.departTime ?? '');
  const [arriveTime, setArriveTime] = useState(flight.arriveTime ?? '');
  const [terminal, setTerminal] = useState(flight.terminal ?? '');
  const [gate, setGate] = useState(flight.gate ?? '');
  const [seat, setSeat] = useState(flight.seat ?? '');
  const [pnr, setPnr] = useState(flight.pnr ?? '');
  const [error, setError] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const clean = cleanFlightNumber(number);
    if (clean === null) {
      setError(true);
      return;
    }
    const next: Flight = { id: flight.id, from: flight.from, to: flight.to };
    if (flight.date) next.date = flight.date;
    if (clean) next.flightNumber = clean;
    if (airline.trim()) next.airline = airline.trim();
    if (departTime) next.departTime = departTime;
    if (arriveTime) next.arriveTime = arriveTime;
    if (terminal.trim()) next.terminal = terminal.trim();
    if (gate.trim()) next.gate = gate.trim();
    const seatCode = seat.replace(/\s+/g, '').toUpperCase();
    const pnrCode = pnr.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (seatCode) next.seat = seatCode;
    if (pnrCode) next.pnr = pnrCode;
    setError(false);
    if (await onSave(next)) track({ name: 'flight_details_saved' });
  }

  const field = (
    label: string,
    value: string,
    set: (v: string) => void,
    extra: { type?: string; maxLength?: number; placeholder?: string } = {},
  ) => (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      <input
        className={styles.input}
        value={value}
        onChange={(event) => set(event.target.value)}
        {...extra}
      />
    </label>
  );

  return (
    <BusyForm
      className={styles.form}
      aria-label={format(t.detailsFor, { route: `${flight.from} → ${flight.to}` })}
      onSubmit={submit}
      onKeyDown={(event) => event.key === 'Escape' && onCancel()}
    >
      <div className={styles.fields}>
        {field(messages.trips.flightNumber, number, setNumber, {
          maxLength: 10,
          placeholder: messages.trips.flightNumberPlaceholder,
        })}
        {field(t.airline, airline, setAirline, {
          maxLength: AIRLINE_MAX_LENGTH,
          placeholder: t.airlinePlaceholder,
        })}
        {[
          [t.departTime, departTime, setDepartTime],
          [t.arriveTime, arriveTime, setArriveTime],
        ].map(([label, value, set]) => (
          <label key={label as string} className={styles.field}>
            <span className={styles.label}>{label as string}</span>
            <TimeField
              className={styles.input}
              value={value as string}
              onChange={set as (v: string) => void}
            />
          </label>
        ))}
        {field(t.terminal, terminal, setTerminal, { maxLength: GATE_MAX_LENGTH })}
        {field(t.gate, gate, setGate, { maxLength: GATE_MAX_LENGTH })}
        {field(t.seat, seat, setSeat, { maxLength: SEAT_MAX_LENGTH })}
        {field(t.pnr, pnr, setPnr, { maxLength: PNR_MAX_LENGTH })}
      </div>
      <p className={styles.stopMeta}>{t.localTimes}</p>
      {error && (
        <p className={styles.error} role="alert">
          {t.badNumber}
        </p>
      )}
      <div className={styles.buttons}>
        <button type="button" className={styles.secondary} onClick={onCancel}>
          {messages.trips.cancel}
        </button>
        <button type="submit" className={styles.primary}>
          {messages.trips.save}
        </button>
      </div>
    </BusyForm>
  );
}

function AddFlight({ onAdd }: { onAdd: (flight: Flight) => Promise<boolean> }) {
  const messages = useMessages();
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(0);
  const [from, setFrom] = useState<string>();
  const [to, setTo] = useState<string>();
  const [date, setDate] = useState('');
  const [number, setNumber] = useState('');
  const [badNumber, setBadNumber] = useState(false);
  const same = Boolean(from && to && from === to);

  if (!open) {
    return (
      <button type="button" className={styles.ghost} onClick={() => setOpen(true)}>
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M8 3.5v9M3.5 8h9" />
        </svg>
        {messages.trips.addFlight}
      </button>
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!from || !to || same) return;
    const clean = cleanFlightNumber(number);
    if (clean === null) {
      setBadNumber(true);
      return;
    }
    setBadNumber(false);
    const ok = await onAdd({
      id: newId(),
      from,
      to,
      ...(date ? { date } : {}),
      ...(clean ? { flightNumber: clean } : {}),
    });
    if (ok) {
      // Saved: the form closes, as for stops (2026-12-08 feedback: an open form looked unsaved).
      // The next "Uçuş ekle" starts where this leg landed.
      setFrom(to);
      setTo(undefined);
      setNumber('');
      setKey((k) => k + 1);
      setOpen(false);
    }
  }

  return (
    <BusyForm
      key={key}
      className={styles.form}
      aria-label={messages.trips.addFlight}
      onSubmit={submit}
      onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
    >
      <div className={styles.fields}>
        <AirportPicker
          label={messages.trips.from}
          placeholder={messages.trips.airportPlaceholder}
          {...(from ? { value: from } : {})}
          onPick={setFrom}
        />
        <AirportPicker
          label={messages.trips.to}
          placeholder={messages.trips.airportPlaceholder}
          onPick={setTo}
        />
        <label className={styles.field}>
          <span className={styles.label}>{messages.trips.flightDate}</span>
          <input
            type="date"
            className={styles.input}
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>{messages.trips.flightNumber}</span>
          <input
            className={styles.input}
            value={number}
            maxLength={10}
            placeholder={messages.trips.flightNumberPlaceholder}
            onChange={(event) => setNumber(event.target.value)}
          />
        </label>
      </div>
      {same && (
        <p className={styles.error} role="alert">
          {messages.trips.sameAirport}
        </p>
      )}
      {badNumber && (
        <p className={styles.error} role="alert">
          {messages.flight.badNumber}
        </p>
      )}
      <div className={styles.buttons}>
        <button type="button" className={styles.secondary} onClick={() => setOpen(false)}>
          {messages.trips.cancel}
        </button>
        <button type="submit" className={styles.primary} disabled={!from || !to || same}>
          {messages.trips.save}
        </button>
      </div>
    </BusyForm>
  );
}
