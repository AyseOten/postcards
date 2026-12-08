import type { CountryCode, CountryMark } from '../types';
import { newTrip, tripSpan, type Trip } from './index';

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
