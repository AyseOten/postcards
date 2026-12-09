import type { CountryCode, CountryMark } from '../types';
import { newTrip, tripSpan, type ChecklistCategory, type ChecklistItem, type Trip } from './index';

/**
 * Trips made automatically from marks (2026-12-08, product owner): marking a country "Gittim" or
 * "Yaşadım" adds a trip for it, so Seyahatlerim shows every place you have been and the year can
 * be set from there. Reversible choices, noted in the PR: one undated stop titled with the
 * country's name; nothing for countries already in a trip; existing marks are not backfilled.
 */

/** A new one-stop, undated trip for the country, or undefined when a trip already has it. */
export function autoTrip(
  code: CountryCode,
  trips: readonly Trip[],
  ids: { trip: string; stop: string },
  title: string,
  now: Date,
): Trip | undefined {
  if (trips.some((t) => t.stops.some((s) => s.countryCode === code))) return undefined;
  const result = newTrip(ids.trip, { title, stops: [{ id: ids.stop, countryCode: code }] }, now);
  return result.ok ? result.trip : undefined;
}

/**
 * The automatic trip for the country if nobody has touched it since (one bare stop, no dates,
 * flights or spending, never edited), so undoing the mark can take it away too.
 */
export function untouchedAutoTrip(code: CountryCode, trips: readonly Trip[]): Trip | undefined {
  return trips.find(
    (t) =>
      t.createdAt === t.updatedAt &&
      !t.start &&
      !t.end &&
      t.flights.length === 0 &&
      t.expenses.length === 0 &&
      t.stops.length === 1 &&
      t.stops[0]?.countryCode === code &&
      !t.stops[0].place &&
      !t.stops[0].arrival &&
      !t.stops[0].departure,
  );
}

/**
 * First-visit years that the trips say should change: for each marked country, the year of its
 * earliest dated trip that has begun, when the mark has no year or a later one. The year is
 * "changed from Seyahatlerim" this way.
 */
export function firstVisitYearsFromTrips(
  trips: readonly Trip[],
  marks: readonly CountryMark[],
  today: string,
): { countryCode: CountryCode; year: number }[] {
  const earliest = new Map<CountryCode, number>();
  for (const trip of trips) {
    const { start } = tripSpan(trip);
    if (!start || start > today) continue;
    const year = Number(start.slice(0, 4));
    for (const stop of trip.stops) {
      const day = stop.arrival ?? start;
      const stopYear = day <= today ? Number(day.slice(0, 4)) : year;
      const known = earliest.get(stop.countryCode);
      if (known === undefined || stopYear < known) earliest.set(stop.countryCode, stopYear);
    }
  }
  const changes: { countryCode: CountryCode; year: number }[] = [];
  for (const mark of marks) {
    if (mark.status !== 'visited' && mark.status !== 'lived') continue;
    const year = earliest.get(mark.countryCode);
    if (year === undefined) continue;
    if (mark.firstVisitYear === undefined || year < mark.firstVisitYear)
      changes.push({ countryCode: mark.countryCode, year });
  }
  return changes;
}

/**
 * When the trip's own dates do not cover its stops and flights (2026-12-09: a trip set to
 * 11–13 December with stops on 21–28 December), the dates that would: from the first to the
 * last stop or flight day. Undefined when everything fits or the trip
 * has no dates of its own.
 */
export function tripDatesToFit(trip: Trip): { start: string; end: string } | undefined {
  if (!trip.start) return undefined;
  const own = [trip.start, trip.end ?? trip.start];
  const inner = [
    ...trip.stops.flatMap((s) => [s.arrival, s.departure]),
    ...trip.flights.map((f) => f.date),
  ].filter((day): day is string => Boolean(day));
  if (inner.length === 0) return undefined;
  const ownStart = own[0] as string;
  const ownEnd = own[1] as string;
  if (inner.every((day) => day >= ownStart && day <= ownEnd)) return undefined;
  // The stops' and flights' days are the ones to trust: they were entered one by one.
  const sorted = [...inner].sort();
  return { start: sorted[0] as string, end: sorted.at(-1) as string };
}

/**
 * The suggested checklist (Phase 3.5 spec §5.2), as keys the app turns into text in the user's
 * language when they add it. The visa item never says a visa is valid.
 */
export const SUGGESTED_CHECKLIST: readonly { key: string; category: ChecklistCategory }[] = [
  { key: 'passport', category: 'documents' },
  { key: 'visa', category: 'documents' },
  { key: 'insurance', category: 'documents' },
  { key: 'tickets', category: 'documents' },
  { key: 'stay', category: 'documents' },
  { key: 'airportTransfer', category: 'transport' },
  { key: 'money', category: 'money' },
  { key: 'sim', category: 'money' },
  { key: 'addresses', category: 'other' },
  { key: 'emergency', category: 'other' },
];

/** "7/10 hazır" (Phase 3.5 spec §5.2). */
export function checklistProgress(items: readonly ChecklistItem[] = []): {
  done: number;
  total: number;
} {
  return { done: items.filter((i) => i.done).length, total: items.length };
}

/**
 * Another trip's checklist for a new trip (Phase 3.5 spec §5.2): the same items, unticked,
 * with new ids and without due dates, which belonged to the old trip.
 */
export function copyChecklist(
  from: readonly ChecklistItem[],
  newId: () => string,
): ChecklistItem[] {
  return from.map(({ text, category, note }) => ({
    id: newId(),
    text,
    done: false,
    category,
    ...(note ? { note } : {}),
  }));
}
