'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useMemo, useState, type FormEvent } from 'react';
import {
  daysBetween,
  getPlaceName,
  isBeenThere,
  localDay,
  memoriesOfTrip,
  newTrip,
  pastTripsByYear,
  seasonOf,
  sortTrips,
  tripCountries,
  tripDays,
  tripSpan,
  tripStatus,
  totalIn,
  yearRecap,
  type CountryCode,
  type Postcard,
  type Trip,
} from '@postcards/core';
import { flightKm } from '@postcards/core/airports';
import type { MarksRepository, PostcardsRepository, TripsRepository } from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { newId } from '../../lib/id';
import { marksRepository, postcardsRepository, tripsRepository } from '../../lib/repositories';
import { useMemories } from '../explore/useMemories';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import { useMarks } from '../map/useMarks';
import { CountryPicker } from './CountryPicker';
import { useMoney } from '../useMoney';
import styles from './Trips.module.css';
import { useTrips } from './useTrips';

/** "3 Nis 2026" or "3–7 Nis 2026" for a trip's dates, in the user's language. */
export function useDateRange() {
  const locale = useLocale();
  return (start?: string, end?: string) => {
    if (!start) return undefined;
    const date = (d: string) => new Date(`${d}T00:00:00Z`);
    const fmt = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
    return !end || end === start
      ? fmt.format(date(start))
      : fmt.formatRange(date(start), date(end));
  };
}

/**
 * The Seyahatler tab (Phase 3 spec §5.1): "Yeni seyahat", upcoming and ongoing trips with a
 * countdown, past trips by year and trips without dates. Everything stays on the device.
 */
export function TripsView({
  repository = tripsRepository,
  marks: marksRepo = marksRepository,
  postcards: postcardsRepo = postcardsRepository,
}: {
  repository?: TripsRepository;
  marks?: MarksRepository;
  postcards?: PostcardsRepository;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const router = useRouter();
  const { trips, loaded, save } = useTrips(repository);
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
  const summary = {
    trips: trips.length,
    countries: new Set(past.flatMap(tripCountries)).size,
    days: past.reduce((sum, t) => sum + (tripDays(t) ?? 0), 0),
    flights: past.reduce((sum, t) => sum + t.flights.length, 0),
    km: past.flatMap((t) => t.flights).reduce((sum, f) => sum + (flightKm(f.from, f.to) ?? 0), 0),
  };

  /** The most recently marked visited or lived country, for the empty state's suggestion. */
  const lastVisited = [...marks]
    .filter(isBeenThere)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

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

      {loaded && trips.length === 0 && !creating && (
        <section className={styles.empty}>
          <h2 className={styles.sectionTitle}>{messages.trips.emptyTitle}</h2>
          <p className={styles.muted}>{messages.trips.emptyText}</p>
          {lastVisited && (
            <p className={styles.suggest}>
              <span className={styles.flagChip} aria-hidden="true">
                <Flag code={lastVisited.countryCode} />
              </span>
              {format(messages.trips.suggest, { country: name(lastVisited.countryCode) })}
              <button
                type="button"
                className={styles.secondary}
                onClick={() => void create({ title: '', country: lastVisited.countryCode })}
              >
                {messages.trips.suggestAdd}
              </button>
            </p>
          )}
        </section>
      )}

      {past.length > 0 && (
        <dl className={styles.summary}>
          {[
            [messages.trips.summaryTrips, summary.trips],
            [messages.trips.summaryCountries, summary.countries],
            [messages.trips.summaryDays, summary.days],
            [messages.trips.summaryFlights, summary.flights],
            [messages.trips.summaryKm, summary.km.toLocaleString(locale)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {ahead.length > 0 && (
        <section className={styles.section} aria-labelledby="trips-upcoming">
          <h2 id="trips-upcoming" className={styles.sectionTitle}>
            {messages.trips.upcoming}
          </h2>
          <ul className={styles.cards}>
            {ahead.map((trip) => (
              <li key={trip.id}>
                <TripCard trip={trip} today={today} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {years.map(([year, list]) => (
        <section key={year} className={styles.section} aria-labelledby={`trips-${year}`}>
          <h2 id={`trips-${year}`} className={styles.year}>
            {year}
          </h2>
          <ol className={styles.timeline}>
            {list.map((trip) => (
              <TimelineEntry
                key={trip.id}
                trip={trip}
                memories={memoriesOfTrip(trip, memories)}
                badge={
                  trip.id === past[0]?.id
                    ? messages.trips.lastTrip
                    : trip.id === past.at(-1)?.id && past.length > 1
                      ? messages.trips.firstTrip
                      : undefined
                }
              />
            ))}
          </ol>
          <YearRecapPanel year={year} trips={list} today={today} />
        </section>
      ))}

      {undated.length > 0 && (
        <section className={styles.section} aria-labelledby="trips-undated">
          <h2 id="trips-undated" className={styles.sectionTitle}>
            {messages.trips.undated}
          </h2>
          <ul className={styles.cards}>
            {undated.map((trip) => (
              <li key={trip.id}>
                <TripCard trip={trip} today={today} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** "12 gün kaldı", "Yarın başlıyor", "Şu an seyahattesin" or nothing, for a trip and a day. */
export function useCountdown() {
  const messages = useMessages();
  return (trip: Trip, today: string): string | undefined => {
    const { start } = tripSpan(trip);
    const status = tripStatus(trip, today);
    const until = start ? daysBetween(today, start) : undefined;
    if (status === 'ongoing') return messages.trips.ongoing;
    if (status === 'upcoming' && until !== undefined)
      return until === 1 ? messages.trips.tomorrow : format(messages.trips.countdown, { count: until });
    if (status !== 'past' && until === 0) return messages.trips.today;
    return undefined;
  };
}

/** A trip in the list: flags, title, dates, length and, when ahead, the countdown. */
function TripCard({ trip, today }: { trip: Trip; today: string }) {
  const messages = useMessages();
  const locale = useLocale();
  const range = useDateRange();
  const { start, end } = tripSpan(trip);
  const status = tripStatus(trip, today);
  const days = tripDays(trip);
  const countries = tripCountries(trip);
  const countdown = useCountdown()(trip, today);

  return (
    <Link href={`/${locale}/trips/${trip.id}`} className={styles.card} data-status={status}>
      <span className={styles.cardFlags} aria-hidden="true">
        {countries.slice(0, 4).map((code) => (
          <span key={code} className={styles.flagChip}>
            <Flag code={code} />
          </span>
        ))}
        {countries.length > 4 && <span className={styles.more}>+{countries.length - 4}</span>}
      </span>
      <span className={styles.cardTitle}>{trip.title}</span>
      <span className={styles.cardMeta}>
        {[
          range(start, end) ?? messages.trips.datesNone,
          days ? format(messages.trips.days, { count: days }) : undefined,
          trip.stops.length
            ? format(messages.trips.stopsCount, { count: trip.stops.length })
            : undefined,
        ]
          .filter(Boolean)
          .join(' · ')}
      </span>
      {countdown && <span className={styles.countdown}>{countdown}</span>}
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
    <form
      className={styles.form}
      aria-labelledby={`${id}-title`}
      onSubmit={(event) => void submit(event)}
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
    </form>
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
      <button type="button" className={styles.secondary} onClick={() => void share()}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
        </svg>
        {messages.trips.shareYear}
      </button>
    </aside>
  );
}

/**
 * A past trip on the timeline (Phase 3 spec §5.1, after the Stitch design): a dot on the rail,
 * then the season, title and flags, a badge for the first and latest trip, days and km, the
 * places, a line from its first memory and its countries as chips.
 */
function TimelineEntry({
  trip,
  memories,
  badge,
}: {
  trip: Trip;
  memories: readonly Postcard[];
  badge?: string;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const { start } = tripSpan(trip);
  const days = tripDays(trip);
  const countries = tripCountries(trip);
  const km = trip.flights.reduce((sum, f) => sum + (flightKm(f.from, f.to) ?? 0), 0);
  const places = trip.stops
    .map((s) => s.place)
    .filter(Boolean)
    .join(' · ');
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;

  return (
    <li className={styles.entry}>
      <span className={styles.railDot} data-badge={badge ? 'yes' : undefined} aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          {badge ? <path d="M5 21V4h11l-1.5 4L16 12H5" /> : <path d="M5 12.5l4.5 4.5L19 7.5" />}
        </svg>
      </span>
      <Link href={`/${locale}/trips/${trip.id}`} className={styles.entryCard}>
        <span className={styles.entryHead}>
          {start && (
            <span className={styles.season}>
              {start.slice(0, 4)} {messages.trips.seasons[seasonOf(start)]}
            </span>
          )}
          <span className={styles.entryTitle}>{trip.title}</span>
          <span className={styles.cardFlags} aria-hidden="true">
            {countries.slice(0, 3).map((code) => (
              <span key={code} className={styles.flagChip}>
                <Flag code={code} />
              </span>
            ))}
          </span>
          {badge && <span className={styles.badge}>{badge}</span>}
          <span className={styles.entryMeta}>
            {[
              days ? format(messages.trips.days, { count: days }) : undefined,
              km ? format(messages.trips.km, { count: km.toLocaleString(locale) }) : undefined,
            ]
              .filter(Boolean)
              .join(' • ')}
          </span>
        </span>
        {(places || memories[0]) && (
          <span className={styles.entryText}>
            {places && <strong>{places}</strong>}
            {places && memories[0] && ' – '}
            {memories[0]?.text}
          </span>
        )}
        <span className={styles.chips}>
          {countries.map((code) => (
            <span key={code} className={styles.chip}>
              {name(code)}
            </span>
          ))}
          {memories.length > 0 && (
            <span className={styles.chip} data-kind="memories">
              {format(messages.trips.memoryCount, { count: memories.length })}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
