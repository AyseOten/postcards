import type { CountryCode } from '../types';
import { tripCountries, tripDays, tripSpan, tripStatus, type Trip } from './index';

/** Text in an iCalendar value: backslash, comma, semicolon and line breaks escaped (RFC 5545). */
function escapeText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** Lines longer than 75 characters are folded, continuing with a space. */
function fold(line: string): string {
  const parts: string[] = [];
  let rest = line;
  while ([...rest].length > 74) {
    const chars = [...rest];
    parts.push(chars.slice(0, 74).join(''));
    rest = ` ${chars.slice(74).join('')}`;
  }
  parts.push(rest);
  return parts.join('\r\n');
}

const compact = (day: string) => day.replace(/-/g, '');

/** The day after "YYYY-MM-DD" (an all-day event ends the day after its last day). */
function nextDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, (d ?? 1) + 1));
  return date.toISOString().slice(0, 10);
}

/** One all-day event of "Takvime ekle": its first and last day, both included. */
export interface TripCalendarEvent {
  key: string;
  start: string;
  end: string;
  title: string;
  notes?: string;
}

/**
 * The events of "Takvime ekle" (Phase 3 spec §5.7): the trip as an all-day event, and each dated
 * flight as an all-day event on its day ("IST → HND · TK198"). Shared by the web's .ics file and
 * the phone's calendar. Empty for a trip without dates.
 */
export function tripCalendarEvents(
  trip: Trip,
  countryName: (code: CountryCode) => string,
): TripCalendarEvent[] {
  const { start, end } = tripSpan(trip);
  if (!start) return [];
  const countries = tripCountries(trip).map(countryName).join(', ');
  return [
    {
      key: `trip-${trip.id}`,
      start,
      end: end ?? start,
      title: trip.title,
      ...(countries ? { notes: countries } : {}),
    },
    ...trip.flights
      .filter((f): f is typeof f & { date: string } => Boolean(f.date))
      .map((f) => ({
        key: `flight-${f.id}`,
        start: f.date,
        end: f.date,
        title: `${f.from} → ${f.to}${f.flightNumber ? ` · ${f.flightNumber}` : ''}`,
      })),
  ];
}

/**
 * "Takvime ekle" on the web: the events above as an .ics file. Made on the device; nothing is
 * sent anywhere. Returns undefined for a trip without dates.
 */
export function tripCalendar(
  trip: Trip,
  options: { now: Date; domain: string; countryName: (code: CountryCode) => string },
): string | undefined {
  const events = tripCalendarEvents(trip, options.countryName);
  if (!events.length) return undefined;
  const stamp = options.now
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${options.domain}//Trips//EN`,
    'CALSCALE:GREGORIAN',
    ...events.flatMap((e) => [
      'BEGIN:VEVENT',
      `UID:${e.key}@${options.domain}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(e.start)}`,
      `DTEND;VALUE=DATE:${compact(nextDay(e.end))}`,
      `SUMMARY:${escapeText(e.title)}`,
      ...(e.notes ? [`DESCRIPTION:${escapeText(e.notes)}`] : []),
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

/** One year of travel (Phase 3 spec §5.8): the trips that started in it and what they add up to. */
export interface YearRecap {
  year: number;
  trips: number;
  countries: CountryCode[];
  flights: number;
  days: number;
}

/** The recap of the past trips that started in `year` (upcoming trips never count). */
export function yearRecap(trips: readonly Trip[], year: number, today: string): YearRecap {
  const inYear = trips.filter(
    (t) => tripStatus(t, today) === 'past' && (tripSpan(t).start ?? '').startsWith(`${year}-`),
  );
  return {
    year,
    trips: inYear.length,
    countries: [...new Set(inYear.flatMap(tripCountries))],
    flights: inYear.reduce((sum, t) => sum + t.flights.length, 0),
    days: inYear.reduce((sum, t) => sum + (tripDays(t) ?? 0), 0),
  };
}
