'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import {
  getPlaceName,
  localDay,
  memoriesOfTrip,
  newTrip,
  pastTripsByYear,
  tripAirports,
  sortTrips,
  tripCountries,
  tripDays,
  tripSpan,
  tripStatus,
  totalIn,
  yearRecap,
  type CountryCode,
  type Trip,
  autoTrip,
  tripSuggestions,
} from '@postcards/core';
import { flightKm } from '@postcards/core/airports';
import {
  retireAutoTripsOnce,
  type DocumentsRepository,
  type MarksRepository,
  type PostcardsRepository,
  type TripsRepository,
} from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { formatDateRange, newId, notifyDataChanged, tripCountdown } from '@postcards/app';
import {
  documentsRepository,
  marksRepository,
  postcardsRepository,
  tripsRepository,
} from '../../lib/repositories';
import { useMemories } from '@postcards/app';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import { useMarks } from '../map/useMarks';
import { CountryPicker } from './CountryPicker';
import { SuggestionDialog } from './SuggestionDialog';
import { money, useMoney } from '../useMoney';
import styles from './Trips.module.css';
import { useTrips } from './useTrips';
import { BusyForm } from '../BusyForm';

/** "3 Nis 2026" or "3–7 Nis 2026" for a trip's dates, in the user's language. */
export function useDateRange() {
  const locale = useLocale();
  return (start?: string, end?: string) => formatDateRange(locale, start, end);
}

/**
 * The Seyahatler tab (Phase 3 spec §5.1): "Yeni seyahat", upcoming and ongoing trips with a
 * countdown, past trips by year and trips without dates. Everything stays on the device.
 */
export function TripsView({
  repository = tripsRepository,
  marks: marksRepo = marksRepository,
  postcards: postcardsRepo = postcardsRepository,
  documents: documentsRepo = documentsRepository,
}: {
  repository?: TripsRepository;
  marks?: MarksRepository;
  postcards?: PostcardsRepository;
  documents?: DocumentsRepository;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const router = useRouter();
  const { trips, loaded, save } = useTrips(repository);
  // Documents of trips that are gone (deleted here or on another device) are freed here, not at
  // deletion time, so a deleted trip can still be brought back with its documents (spec §5.4).
  const tripIds = loaded ? trips.map((t) => t.id).join(',') : undefined;
  useEffect(() => {
    if (tripIds === undefined) return;
    void documentsRepo.keepOnly(tripIds ? tripIds.split(',') : []).catch(() => undefined);
  }, [documentsRepo, tripIds]);
  const { marks } = useMarks(marksRepo);
  const { memories } = useMemories(postcardsRepo);
  const [creating, setCreating] = useState(false);
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;

  const today = loaded ? localDay(new Date()) : '';
  const sorted = useMemo(() => (today ? sortTrips(trips, today) : []), [trips, today]);
  const ahead = sorted.filter((t) => ['upcoming', 'ongoing'].includes(tripStatus(t, today)));
  const years = useMemo(() => (today ? pastTripsByYear(trips, today) : []), [trips, today]);
  const undated = sorted.filter((t) => tripStatus(t, today) === 'undated');
  const past = years.flatMap(([, list]) => list);
  const { home, rates } = useMoney();
  /** A past trip's spending in the home currency, for its card; private, never shared. */
  const spent = (trip: Trip) =>
    trip.expenses.length
      ? money(locale, totalIn(trip.expenses, home, rates).total, home)
      : undefined;
  const summary = {
    trips: trips.length,
    countries: new Set(past.flatMap(tripCountries)).size,
    days: past.reduce((sum, t) => sum + (tripDays(t) ?? 0), 0),
    flights: past.reduce((sum, t) => sum + t.flights.length, 0),
    km: past.flatMap((t) => t.flights).reduce((sum, f) => sum + (flightKm(f.from, f.to) ?? 0), 0),
  };

  // Countries you have been to that are in no trip yet (ADR 0032, revised 2026-12-10).
  const suggestions = loaded ? tripSuggestions(marks, trips) : [];
  const [suggested, setSuggested] = useState<CountryCode>();
  // Once per device: the old automatic trips nobody touched become suggestions.
  useEffect(() => {
    if (!loaded) return;
    void retireAutoTripsOnce(repository, postcardsRepo)
      .then((count) => {
        if (count) notifyDataChanged();
      })
      .catch(() => undefined);
  }, [loaded, repository, postcardsRepo]);

  /** Makes the suggested country a real trip and opens it for dates or a memory. */
  async function fromSuggestion(code: CountryCode, next: 'dates' | 'memory') {
    setSuggested(undefined);
    const trip = autoTrip(code, trips, { trip: newId(), stop: newId() }, name(code), new Date());
    if (!trip || !(await save(trip))) return;
    track({ name: 'trip_created' });
    router.push(
      `/${locale}/trips/${trip.id}${next === 'dates' ? '?edit=dates' : '?memory=new#trip-memories'}`,
    );
  }

  async function create(input: {
    title: string;
    start?: string;
    end?: string;
    country?: CountryCode;
  }) {
    const result = newTrip(
      newId(),
      {
        title: input.title || (input.country ? name(input.country) : ''),
        ...(input.start ? { start: input.start } : {}),
        ...(input.end ? { end: input.end } : {}),
        stops: input.country ? [{ id: newId(), countryCode: input.country }] : [],
      },
      new Date(),
    );
    if (!result.ok) return false;
    if (!(await save(result.trip))) return false;
    track({ name: 'trip_created' });
    router.push(`/${locale}/trips/${result.trip.id}`);
    return true;
  }

  return (
    <div className={styles.view} data-loaded={loaded || undefined}>
      <header className={styles.head}>
        <div>
          <h1 className={styles.title}>{messages.trips.title}</h1>
          <p className={styles.intro}>{messages.trips.intro}</p>
        </div>
        {!creating && (
          <button type="button" className={styles.primary} onClick={() => setCreating(true)}>
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M8 3.5v9M3.5 8h9" />
            </svg>
            {messages.trips.new}
          </button>
        )}
      </header>

      {creating && <NewTripForm onCancel={() => setCreating(false)} onCreate={create} />}

      {loaded && trips.length === 0 && suggestions.length === 0 && !creating && (
        // What a trip gives and one clear start (2026-12-10 feedback: the page looked empty).
        <section className={styles.emptyTrips} aria-labelledby="trips-empty">
          <span className={styles.emptyIcon} aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M3 11l18-8-8 18-2-8z" />
            </svg>
          </span>
          <h2 id="trips-empty" className={styles.sectionTitle}>
            {messages.trips.emptyTitle}
          </h2>
          <p className={styles.muted}>{messages.trips.emptyText}</p>
          <ul className={styles.emptyFeatures}>
            {messages.trips.emptyFeatures.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          <button type="button" className={styles.primary} onClick={() => setCreating(true)}>
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M8 3.5v9M3.5 8h9" />
            </svg>
            {messages.trips.new}
          </button>
          <p className={styles.emptyHint}>{messages.trips.emptyHint}</p>
        </section>
      )}

      {ahead.length > 0 && (
        <section className={styles.section} aria-labelledby="trips-upcoming">
          <div className={styles.sectionHead}>
            <h2 id="trips-upcoming" className={styles.sectionTitle}>
              {messages.trips.upcoming}
            </h2>
            <span className={styles.sectionMeta}>
              {format(messages.trips.planCount, { count: ahead.length })}
            </span>
          </div>
          <ul className={styles.cards}>
            {ahead.map((trip) => (
              <li key={trip.id}>
                <TripCard trip={trip} today={today} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {years.length > 0 && (
        <div className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>{messages.trips.past}</h2>
            <span className={styles.sectionMeta}>
              {[
                `${past.length} ${messages.trips.summaryTrips.toLocaleLowerCase(locale)}`,
                `${summary.countries} ${messages.trips.summaryCountries.toLocaleLowerCase(locale)}`,
                `${summary.days} ${messages.trips.summaryDays.toLocaleLowerCase(locale)}`,
              ].join(' · ')}
            </span>
          </div>
          <div className={styles.timeline}>
            {years.map(([year, list]) => (
              <section
                key={year}
                className={`${styles.yearGroup} ${styles.timelineYear}`}
                aria-labelledby={`trips-${year}`}
              >
                <h3 id={`trips-${year}`} className={styles.yearRule}>
                  <span className={styles.yearChip}>{year}</span>
                </h3>
                <ul className={styles.cards}>
                  {list.map((trip) => (
                    <li key={trip.id}>
                      <TripCard
                        trip={trip}
                        today={today}
                        memories={memoriesOfTrip(trip, memories, trips).length}
                        spent={spent(trip)}
                      />
                    </li>
                  ))}
                </ul>
                <YearRecapPanel year={year} trips={list} today={today} />
              </section>
            ))}
          </div>
        </div>
      )}

      {undated.length > 0 && (
        <section className={styles.section} aria-labelledby="trips-undated">
          <h2 id="trips-undated" className={styles.sectionTitle}>
            {messages.trips.undated}
          </h2>
          <p className={styles.undatedHint}>{messages.trips.undatedHint}</p>
          <ul className={styles.cards}>
            {undated.map((trip) => (
              <li key={trip.id}>
                <TripCard trip={trip} today={today} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {suggestions.length > 0 && (
        <section className={styles.section} aria-labelledby="trips-suggestions">
          <h2 id="trips-suggestions" className={styles.sectionTitle}>
            {messages.trips.suggestionsTitle} · {suggestions.length}
          </h2>
          <p className={styles.undatedHint}>{messages.trips.suggestionsHint}</p>
          <ul className={styles.suggestions}>
            {suggestions.map((mark) => (
              <li key={mark.countryCode}>
                <button
                  type="button"
                  className={styles.suggestion}
                  onClick={() => setSuggested(mark.countryCode)}
                >
                  <span className={styles.flagChip} aria-hidden="true">
                    <Flag code={mark.countryCode} />
                  </span>
                  {name(mark.countryCode)}
                </button>
              </li>
            ))}
          </ul>
          <SuggestionDialog
            country={suggested ? name(suggested) : undefined}
            onClose={() => setSuggested(undefined)}
            onDates={() => suggested && void fromSuggestion(suggested, 'dates')}
            onMemory={() => suggested && void fromSuggestion(suggested, 'memory')}
          />
        </section>
      )}
    </div>
  );
}

/** "12 gün kaldı", "Yarın başlıyor", "Şu an seyahattesin" or nothing, for a trip and a day. */
export function useCountdown() {
  const messages = useMessages();
  return (trip: Trip, today: string): string | undefined => tripCountdown(messages, trip, today);
}

/**
 * A trip in the list (2026-12-08 design): its state (countdown or "Tamamlandı"), title, dates and
 * flags, and a route strip: the airports (or the places) and, ahead, the stops and flights; past,
 * the money spent (on this device only). The strip's arc is decorative.
 */
function TripCard({
  trip,
  today,
  memories = 0,
  spent,
}: {
  trip: Trip;
  today: string;
  memories?: number;
  spent?: string;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const range = useDateRange();
  const { start, end } = tripSpan(trip);
  const status = tripStatus(trip, today);
  const days = tripDays(trip);
  const countries = tripCountries(trip);
  const countdown = useCountdown()(trip, today);
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const airports = tripAirports(trip);
  const route = airports.length
    ? airports.join(' → ')
    : trip.stops.map((s) => s.place ?? name(s.countryCode)).join(' → ');
  const past = status === 'past';
  const strip = [
    route || undefined,
    ...(past
      ? [spent]
      : [
          trip.stops.length
            ? format(messages.trips.stopsCount, { count: trip.stops.length })
            : undefined,
          trip.flights.length
            ? format(messages.trips.flightsCount, { count: trip.flights.length })
            : undefined,
        ]),
  ].filter(Boolean);

  return (
    <Link href={`/${locale}/trips/${trip.id}`} className={styles.card} data-status={status}>
      <span className={styles.cardTop}>
        <span className={styles.cardText}>
          {past ? (
            <span className={styles.doneChip}>
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="m4 8.5 2.5 2.5L12 5.5" />
              </svg>
              {messages.trips.done}
            </span>
          ) : (
            countdown && (
              <span className={styles.countdownChip}>
                <span className={styles.dot} aria-hidden="true" />
                {countdown}
              </span>
            )
          )}
          <span className={styles.cardTitle}>{trip.title}</span>
          <span className={styles.cardMeta}>
            {[
              range(start, end) ?? messages.trips.datesNone,
              days ? format(messages.trips.days, { count: days }) : undefined,
              memories ? format(messages.trips.memoriesCount, { count: memories }) : undefined,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
        <span className={styles.cardFlags} aria-hidden="true">
          {countries.slice(0, 3).map((code) => (
            <span key={code} className={styles.flagChip}>
              <Flag code={code} />
            </span>
          ))}
          {countries.length > 3 && <span className={styles.more}>+{countries.length - 3}</span>}
        </span>
      </span>
      {strip.length > 0 && (
        <span className={styles.strip} data-past={past || undefined}>
          <span className={styles.stripText}>{strip.join(' · ')}</span>
          <svg className={styles.stripArc} viewBox="0 0 80 24" aria-hidden="true" focusable="false">
            <path d="M6 16 Q40 2 74 16" />
            <circle cx="6" cy="16" r="2.5" data-end="from" />
            <circle cx="74" cy="16" r="2.5" data-end="to" />
          </svg>
        </span>
      )}
    </Link>
  );
}

/** "Yeni seyahat": a name, dates and the first stop; the trip page takes it from there. */
function NewTripForm({
  onCreate,
  onCancel,
}: {
  onCreate: (input: {
    title: string;
    start?: string;
    end?: string;
    country?: CountryCode;
  }) => Promise<boolean>;
  onCancel: () => void;
}) {
  const messages = useMessages();
  const id = useId();
  const [title, setTitle] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [country, setCountry] = useState<CountryCode>();
  const endBeforeStart = Boolean(start && end && end < start);

  async function submit(event: FormEvent) {
    event.preventDefault();
    await onCreate({
      title: title.trim(),
      ...(start ? { start } : {}),
      ...(end ? { end } : {}),
      ...(country ? { country } : {}),
    });
  }

  return (
    <BusyForm
      className={styles.form}
      aria-labelledby={`${id}-title`}
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel();
      }}
    >
      <h2 id={`${id}-title`} className={styles.sectionTitle}>
        {messages.trips.newTitle}
      </h2>
      <div className={styles.fields}>
        <label className={styles.field}>
          <span className={styles.label}>{messages.trips.name}</span>
          <input
            className={styles.input}
            value={title}
            maxLength={60}
            placeholder={messages.trips.namePlaceholder}
            // The form opens because the user asked for a new trip.
            autoFocus
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <CountryPicker
          label={messages.trips.firstStop}
          placeholder={messages.trips.countryPlaceholder}
          onPick={setCountry}
        />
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
        <button
          type="submit"
          className={styles.primary}
          disabled={endBeforeStart || (!title.trim() && !country)}
        >
          {messages.trips.create}
        </button>
      </div>
    </BusyForm>
  );
}

const renderRecap = async (
  ...args: Parameters<typeof import('../../lib/recap-card/draw').renderRecapCard>
) => (await import('../../lib/recap-card/draw')).renderRecapCard(...args);

/**
 * The end of a year in the timeline (Phase 3 spec §5.8): trips, countries, flights, km and days
 * away, and privately the spending in the home currency; "Yılı paylaş" makes a card without
 * spending or upcoming trips.
 */
function YearRecapPanel({ year, trips, today }: { year: number; trips: Trip[]; today: string }) {
  const messages = useMessages();
  const locale = useLocale();
  const { home, rates } = useMoney();
  const recap = yearRecap(trips, year, today);
  const km = trips
    .flatMap((t) => t.flights)
    .reduce((sum, f) => sum + (flightKm(f.from, f.to) ?? 0), 0);
  const spent = totalIn(
    trips.flatMap((t) => t.expenses),
    home,
    rates,
  );
  const number = new Intl.NumberFormat(locale);
  const stats: [string, string][] = [
    [number.format(recap.trips), messages.trips.summaryTrips],
    [number.format(recap.countries.length), messages.trips.summaryCountries],
    ...(recap.flights
      ? ([[number.format(recap.flights), messages.trips.summaryFlights]] as [string, string][])
      : []),
    ...(km ? ([[number.format(km), messages.trips.summaryKm]] as [string, string][]) : []),
    [number.format(recap.days), messages.trips.summaryDays],
  ];

  async function share() {
    const fontFamily = getComputedStyle(document.body).fontFamily;
    const blob = await renderRecap(
      { year, kicker: messages.trips.cardKicker, stats, countries: recap.countries },
      fontFamily,
    );
    const file = new File([blob], `${year}.png`, { type: 'image/png' });
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          text: format(messages.trips.cardShareText, { year }),
        });
        track({ name: 'recap_shared', method: 'share' });
      } catch {
        // Closed the share sheet.
      }
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${year}.png`;
    a.click();
    URL.revokeObjectURL(url);
    track({ name: 'recap_shared', method: 'download' });
  }

  return (
    <aside className={styles.recap} aria-label={format(messages.trips.recapTitle, { year })}>
      <p className={styles.recapTitle}>{format(messages.trips.recapTitle, { year })}</p>
      <dl className={styles.recapStats}>
        {stats.map(([value, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        {spent.total > 0 && (
          <div>
            <dt>
              {messages.trips.recapSpending} <small>({messages.trips.recapPrivate})</small>
            </dt>
            <dd>
              {new Intl.NumberFormat(locale, {
                style: 'currency',
                currency: home,
                maximumFractionDigits: 0,
              }).format(spent.total)}
            </dd>
          </div>
        )}
      </dl>
      {/* The year's countries; each flag opens that year's trip there (2026-12-09). */}
      {recap.countries.length > 0 && (
        <ul className={styles.recapFlags} aria-label={messages.trips.recapCountries}>
          {recap.countries.map((code) => {
            const trip = trips.find((t) => tripCountries(t).includes(code));
            const label = getPlaceName(code)?.[locale] ?? code;
            return (
              <li key={code}>
                {trip ? (
                  <Link
                    href={`/${locale}/trips/${trip.id}`}
                    className={styles.recapFlag}
                    aria-label={format(messages.trips.recapOpenTrip, {
                      country: label,
                      trip: trip.title,
                    })}
                    title={label}
                  >
                    <Flag code={code} />
                  </Link>
                ) : (
                  <span className={styles.recapFlag} title={label}>
                    <Flag code={code} />
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <button type="button" className={styles.secondary} onClick={() => void share()}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
        </svg>
        {messages.trips.shareYear}
      </button>
    </aside>
  );
}
