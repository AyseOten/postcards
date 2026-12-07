'use client';

import Link from 'next/link';
import { useId, useState, type FormEvent } from 'react';
import {
  BRAND,
  countriesToMark,
  editTrip,
  getPlaceName,
  localDay,
  postcardsForCountry,
  STOP_PLACE_MAX_LENGTH,
  TRANSPORT_KINDS,
  tripCalendar,
  tripCountries,
  tripDays,
  tripSpan,
  tripStatus,
  TRIP_TITLE_MAX_LENGTH,
  type CountryCode,
  type Flight,
  type Postcard,
  type TransportKind,
  type Trip,
  type TripStop,
} from '@postcards/core';
import type { MarksRepository, PostcardsRepository, TripsRepository } from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { newId } from '../../lib/id';
import { marksRepository, postcardsRepository, tripsRepository } from '../../lib/repositories';
import { flightKm } from '@postcards/core/airports';
import { useMemories } from '../explore/useMemories';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import { UndoToast } from '../map/UndoToast';
import { useMarks } from '../map/useMarks';
import { AirportPicker } from './AirportPicker';
import { CountryPicker } from './CountryPicker';
import { Spending } from './Spending';
import { useDateRange } from './TripsView';
import styles from './Trips.module.css';
import { useTrips } from './useTrips';

interface Undo {
  text: string;
  run: () => void;
}

/** A memory belongs to a trip when its country is a stop and its date falls in the trip. */
function memoryInTrip(memory: Postcard, trip: Trip): boolean {
  const { start, end } = tripSpan(trip);
  if (!memory.date || !start) return false;
  const from = start.slice(0, memory.date.length);
  const to = (end ?? start).slice(0, memory.date.length);
  return memory.date >= from && memory.date <= to;
}

/**
 * One trip (Phase 3 spec §5.2): title and dates, the stops in order, the "Gittim" offer once it
 * has happened, and the memories from its countries and dates. Changes save at once; removing a
 * stop or the trip can be undone.
 */
export function TripPage({
  id,
  currencies = {},
  repository = tripsRepository,
  marks: marksRepo = marksRepository,
  postcards: postcardsRepo = postcardsRepository,
}: {
  id: string;
  /** Each country's currencies (from the facts, on the server), offered first for spending. */
  currencies?: Readonly<Record<string, readonly string[]>>;
  repository?: TripsRepository;
  marks?: MarksRepository;
  postcards?: PostcardsRepository;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const range = useDateRange();
  const { trips, loaded, save, remove, saveFailed } = useTrips(repository);
  const { marks, setStatus, remove: unmark } = useMarks(marksRepo);
  const { memories } = useMemories(postcardsRepo);
  const [editing, setEditing] = useState(false);
  const [menu, setMenu] = useState(false);
  const [undo, setUndo] = useState<Undo>();
  const [deleted, setDeleted] = useState<Trip>();
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const trip = trips.find((t) => t.id === id);
  const back = `/${locale}/trips`;

  const change = async (changes: Partial<Trip>) => {
    if (!trip) return false;
    const result = editTrip(trip, changes, new Date());
    return result.ok ? save(result.trip) : false;
  };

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
  const { start, end } = tripSpan(trip);
  const days = tripDays(trip);
  const countries = tripCountries(trip);
  const toMark = status === 'past' || status === 'ongoing' ? countriesToMark(trip, marks) : [];
  const tripMemories = countries
    .flatMap((code) => postcardsForCountry(memories, code))
    .filter((memory) => memoryInTrip(memory, trip));

  const moveStop = (index: number, to: number) => {
    const stops = [...trip.stops];
    const [stop] = stops.splice(index, 1);
    if (!stop) return;
    stops.splice(to, 0, stop);
    void change({ stops });
  };

  return (
    <div className={styles.view} data-loaded>
      <BackLink href={back} />

      <section className={styles.tripHead} aria-labelledby="trip-title">
        <div className={styles.tripHeadTop}>
          <span className={styles.cardFlags} aria-hidden="true">
            {countries.map((code) => (
              <span key={code} className={styles.flagChip}>
                <Flag code={code} />
              </span>
            ))}
          </span>
          <button
            type="button"
            className={styles.more}
            aria-expanded={menu}
            aria-label={format(messages.trips.actions, { item: trip.title })}
            onClick={() => setMenu((open) => !open)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="5" cy="12" r="1.6" />
              <circle cx="12" cy="12" r="1.6" />
              <circle cx="19" cy="12" r="1.6" />
            </svg>
          </button>
        </div>
        {menu && (
          <div className={styles.menu}>
            <button
              type="button"
              onClick={() => {
                setEditing(true);
                setMenu(false);
              }}
            >
              {messages.trips.edit}
            </button>
            {start && (
              <button
                type="button"
                onClick={() => {
                  setMenu(false);
                  const ics = tripCalendar(trip, {
                    now: new Date(),
                    domain: BRAND.domain,
                    countryName: name,
                  });
                  if (!ics) return;
                  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'trip.ics';
                  a.click();
                  URL.revokeObjectURL(url);
                  track({ name: 'ics_downloaded' });
                }}
              >
                {messages.trips.calendar}
              </button>
            )}
            <button
              type="button"
              data-danger
              onClick={() => {
                setMenu(false);
                void remove(trip.id).then((ok) => {
                  if (!ok) return;
                  setDeleted(trip);
                  setUndo({
                    text: format(messages.trips.removedTrip, { title: trip.title }),
                    run: () => {
                      void save(trip);
                      setDeleted(undefined);
                    },
                  });
                });
              }}
            >
              {messages.trips.deleteTrip}
            </button>
          </div>
        )}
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
            <h1 id="trip-title" className={styles.title}>
              {trip.title}
            </h1>
            <p className={styles.muted}>
              {[
                range(start, end) ?? messages.trips.datesNone,
                days ? format(messages.trips.days, { count: days }) : undefined,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </>
        )}
        {saveFailed && (
          <p className={styles.error} role="alert">
            {messages.trips.saveFailed}
          </p>
        )}
      </section>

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

      <section className={styles.card2} aria-labelledby="trip-stops">
        <h2 id="trip-stops" className={styles.sectionTitle}>
          {messages.trips.stops}
        </h2>
        {trip.stops.length === 0 ? (
          <p className={styles.muted}>{messages.trips.noStops}</p>
        ) : (
          <ol className={styles.stops}>
            {trip.stops.map((stop, index) => (
              <StopRow
                key={stop.id}
                stop={stop}
                index={index}
                last={index === trip.stops.length - 1}
                onSave={(next) =>
                  change({ stops: trip.stops.map((s) => (s.id === stop.id ? next : s)) })
                }
                onMove={(to) => moveStop(index, to)}
                onRemove={() => {
                  const before = trip.stops;
                  void change({ stops: before.filter((s) => s.id !== stop.id) }).then((ok) => {
                    if (!ok) return;
                    setUndo({
                      text: format(messages.trips.removedStop, { country: name(stop.countryCode) }),
                      run: () => void change({ stops: before }),
                    });
                  });
                }}
              />
            ))}
          </ol>
        )}
        <AddStop onAdd={(stop) => change({ stops: [...trip.stops, stop] })} />
      </section>

      <section className={styles.card2} aria-labelledby="trip-flights">
        <h2 id="trip-flights" className={styles.sectionTitle}>
          {messages.trips.flights}
        </h2>
        {trip.flights.length === 0 ? (
          <p className={styles.muted}>{messages.trips.noFlights}</p>
        ) : (
          <ul className={styles.flights}>
            {trip.flights.map((flight) => (
              <FlightRow
                key={flight.id}
                flight={flight}
                onRemove={() => {
                  const before = trip.flights;
                  void change({ flights: before.filter((f) => f.id !== flight.id) }).then((ok) => {
                    if (!ok) return;
                    setUndo({
                      text: format(messages.trips.removedFlight, {
                        route: `${flight.from} → ${flight.to}`,
                      }),
                      run: () => void change({ flights: before }),
                    });
                  });
                }}
              />
            ))}
          </ul>
        )}
        <AddFlight
          onAdd={async (flight) => {
            const ok = await change({ flights: [...trip.flights, flight] });
            if (ok) track({ name: 'flight_added' });
            return ok;
          }}
        />
      </section>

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

      <section className={styles.card2} aria-labelledby="trip-memories">
        <h2 id="trip-memories" className={styles.sectionTitle}>
          {messages.trips.memories}
        </h2>
        {tripMemories.length === 0 ? (
          <p className={styles.muted}>{messages.trips.memoriesEmpty}</p>
        ) : (
          <ul className={styles.memories}>
            {tripMemories.map((memory) => (
              <li key={memory.id}>
                <Link
                  href={`/${locale}/explore/${memory.countryCode.toLowerCase()}#memories`}
                  className={styles.memory}
                >
                  <span className={styles.flagChip} aria-hidden="true">
                    <Flag code={memory.countryCode} />
                  </span>
                  <span className={styles.memoryText}>{memory.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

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
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        // Blank dates are cleared: undefined values are dropped by editTrip.
        void onSave({ title, start: start || undefined, end: end || undefined });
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
    </form>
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
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const country = getPlaceName(stop.countryCode)?.[locale] ?? stop.countryCode;

  if (editing) {
    return (
      <li className={styles.stop}>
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
    <li className={styles.stop}>
      <div className={styles.stopRow}>
        <span className={styles.stopNumber} aria-hidden="true">
          {index + 1}
        </span>
        <span className={styles.flagChip} aria-hidden="true">
          <Flag code={stop.countryCode} />
        </span>
        <span className={styles.stopText}>
          <span className={styles.stopName}>
            {country}
            {stop.place ? ` · ${stop.place}` : ''}
          </span>
          <span className={styles.stopMeta}>
            {[
              range(stop.arrival, stop.departure),
              stop.transport ? messages.trips.transports[stop.transport] : undefined,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
        <button
          type="button"
          className={styles.more}
          aria-expanded={open}
          aria-label={format(messages.trips.actions, { item: country })}
          onClick={() => setOpen((v) => !v)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="5" cy="12" r="1.6" />
            <circle cx="12" cy="12" r="1.6" />
            <circle cx="19" cy="12" r="1.6" />
          </svg>
        </button>
      </div>
      {open && (
        <div className={styles.menu}>
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setOpen(false);
            }}
          >
            {messages.trips.edit}
          </button>
          <button type="button" disabled={index === 0} onClick={() => onMove(index - 1)}>
            {messages.trips.up}
          </button>
          <button type="button" disabled={last} onClick={() => onMove(index + 1)}>
            {messages.trips.down}
          </button>
          <button
            type="button"
            data-danger
            onClick={() => {
              setOpen(false);
              onRemove();
            }}
          >
            {messages.trips.remove}
          </button>
        </div>
      )}
    </li>
  );
}

function AddStop({ onAdd }: { onAdd: (stop: TripStop) => Promise<boolean> }) {
  const messages = useMessages();
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(0);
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
      key={key}
      onCancel={() => setOpen(false)}
      onSubmit={async (stop) => {
        const ok = await onAdd(stop);
        // A fresh form for the next stop.
        if (ok) setKey((k) => k + 1);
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
    <form
      className={styles.form}
      aria-label={messages.trips.addStop}
      onSubmit={(event) => void submit(event)}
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
    </form>
  );
}

function FlightRow({ flight, onRemove }: { flight: Flight; onRemove: () => void }) {
  const messages = useMessages();
  const locale = useLocale();
  const range = useDateRange();
  const km = flightKm(flight.from, flight.to);
  const route = `${flight.from} → ${flight.to}`;
  return (
    <li className={styles.flight}>
      <span className={styles.flightIcon} aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="M2.5 13.5 21 6l-5.5 13-3-6.5z" />
          <path d="m12.5 12.5 3-3" />
        </svg>
      </span>
      <span className={styles.stopText}>
        <span className={styles.flightRoute}>{route}</span>
        <span className={styles.stopMeta}>
          {[
            km !== undefined
              ? format(messages.trips.km, { count: km.toLocaleString(locale) })
              : undefined,
            range(flight.date),
            flight.flightNumber,
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </span>
      <button
        type="button"
        className={styles.secondary}
        aria-label={`${messages.trips.remove}: ${route}`}
        onClick={onRemove}
      >
        {messages.trips.remove}
      </button>
    </li>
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
  const same = Boolean(from && to && from === to);

  if (!open) {
    return (
      <button type="button" className={styles.secondary} onClick={() => setOpen(true)}>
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
    const ok = await onAdd({
      id: newId(),
      from,
      to,
      ...(date ? { date } : {}),
      ...(number.trim() ? { flightNumber: number.trim() } : {}),
    });
    if (ok) {
      // A fresh form for the next leg, starting where this one landed.
      setFrom(to);
      setTo(undefined);
      setNumber('');
      setKey((k) => k + 1);
    }
  }

  return (
    <form
      key={key}
      className={styles.form}
      aria-label={messages.trips.addFlight}
      onSubmit={(event) => void submit(event)}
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
            maxLength={8}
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
      <div className={styles.buttons}>
        <button type="button" className={styles.secondary} onClick={() => setOpen(false)}>
          {messages.trips.cancel}
        </button>
        <button type="submit" className={styles.primary} disabled={!from || !to || same}>
          {messages.trips.save}
        </button>
      </div>
    </form>
  );
}
