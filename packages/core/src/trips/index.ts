import { isMarkable } from '../countries';
import { sortPostcards, type Postcard } from '../postcards';
import type { CountryCode, CountryMark } from '../types';

/**
 * Trips (Phase 3 spec §4, §5): stops in order, flights entered by hand and spending, all on the
 * device. A trip has no status field: it follows from its dates (`tripStatus`).
 */
export type TransportKind = 'flight' | 'train' | 'car' | 'bus' | 'boat' | 'other';
export const TRANSPORT_KINDS: readonly TransportKind[] = [
  'flight',
  'train',
  'car',
  'bus',
  'boat',
  'other',
];

export type ExpenseCategory = 'stay' | 'transport' | 'food' | 'shopping' | 'activity' | 'other';
export const EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  'stay',
  'transport',
  'food',
  'shopping',
  'activity',
  'other',
];

export interface TripStop {
  id: string;
  countryCode: CountryCode;
  /** Free text until cities (Phase 5), e.g. "Kyoto, Nara". */
  place?: string;
  /** "YYYY-MM-DD". */
  arrival?: string;
  departure?: string;
  /** How the traveller came from the previous stop. */
  transport?: TransportKind;
}

export interface Flight {
  id: string;
  /** IATA codes (ADR 0015). */
  from: string;
  to: string;
  date?: string;
  flightNumber?: string;
  /** Phase 3.5 spec §5.6: entered by hand; no live status. */
  airline?: string;
  /** "HH:MM", local time at each airport. */
  departTime?: string;
  arriveTime?: string;
  terminal?: string;
  gate?: string;
  /** "14C", entered by hand for the boarding pass (2026-12-11). */
  seat?: string;
  /** The booking code (PNR), letters and digits, upper case. Never shared. */
  pnr?: string;
}

/** Phase 3.5 spec §4: the preparation checklist's groups. */
export type ChecklistCategory = 'documents' | 'transport' | 'money' | 'other';
export const CHECKLIST_CATEGORIES: readonly ChecklistCategory[] = [
  'documents',
  'transport',
  'money',
  'other',
];

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
  category: ChecklistCategory;
  /** "YYYY-MM-DD" */
  due?: string;
  note?: string;
}

export type ReservationKind = 'hotel' | 'car' | 'rail' | 'activity' | 'other';
export const RESERVATION_KINDS: readonly ReservationKind[] = [
  'hotel',
  'car',
  'rail',
  'activity',
  'other',
];

/** A booking entered by hand (Phase 3.5 spec §5.3); hotels belong to a stop. */
export interface Reservation {
  id: string;
  kind: ReservationKind;
  name: string;
  stopId?: string;
  address?: string;
  /** "YYYY-MM-DD" and "HH:MM" */
  checkIn?: string;
  checkInTime?: string;
  checkOut?: string;
  checkOutTime?: string;
  confirmation?: string;
  /** "YYYY-MM-DD": the last day to cancel for free. */
  cancelBy?: string;
  note?: string;
}

export interface Expense {
  id: string;
  amount: number;
  /** ISO 4217, e.g. "JPY". */
  currency: string;
  category: ExpenseCategory;
  note?: string;
  date?: string;
}

export interface Trip {
  id: string;
  title: string;
  /** "YYYY-MM-DD"; never in a link or public page while upcoming (ARCHITECTURE §13). */
  start?: string;
  end?: string;
  stops: TripStop[];
  flights: Flight[];
  expenses: Expense[];
  /** Phase 3.5: present only when the trip has some. */
  checklist?: ChecklistItem[];
  reservations?: Reservation[];
  createdAt: string;
  updatedAt: string;
}

export const TRIP_TITLE_MAX_LENGTH = 60;
export const STOP_PLACE_MAX_LENGTH = 60;
export const EXPENSE_NOTE_MAX_LENGTH = 80;
export const FLIGHT_NUMBER_MAX_LENGTH = 8;
export const TRIPS_MAX = 200;
export const STOPS_MAX = 30;
export const FLIGHTS_MAX = 50;
export const EXPENSES_MAX = 300;
export const CHECKLIST_MAX = 60;
export const CHECKLIST_TEXT_MAX_LENGTH = 80;
export const CHECKLIST_NOTE_MAX_LENGTH = 200;
export const RESERVATIONS_MAX = 40;
export const RESERVATION_NAME_MAX_LENGTH = 80;
export const RESERVATION_ADDRESS_MAX_LENGTH = 160;
export const RESERVATION_CONFIRMATION_MAX_LENGTH = 40;
export const RESERVATION_NOTE_MAX_LENGTH = 200;
export const AIRLINE_MAX_LENGTH = 40;
export const GATE_MAX_LENGTH = 10;
export const SEAT_MAX_LENGTH = 5;
export const PNR_MAX_LENGTH = 8;

export type TripError =
  | 'not-an-object'
  | 'invalid-id'
  | 'empty-title'
  | 'title-too-long'
  | 'invalid-date'
  | 'end-before-start'
  | 'invalid-stop'
  | 'too-many-stops'
  | 'invalid-flight'
  | 'too-many-flights'
  | 'invalid-expense'
  | 'too-many-expenses'
  | 'invalid-checklist'
  | 'too-many-checklist'
  | 'invalid-reservation'
  | 'too-many-reservations'
  | 'invalid-created-at'
  | 'invalid-updated-at';

export type TripCheck = { ok: true; trip: Trip } | { ok: false; errors: TripError[] };

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const IATA = /^[A-Z]{3}$/;
const CURRENCY = /^[A-Z]{3}$/;
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T/;
const length = (text: string) => [...text].length;
const line = (value: unknown) =>
  typeof value === 'string'
    ? value
        .replace(/\p{Cc}/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    : '';

/** True for a real calendar day written as "YYYY-MM-DD". */
export function isTripDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = DATE.exec(value);
  if (!match) return false;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

const optionalDate = (value: unknown, errors: TripError[]) => {
  if (value === undefined || value === '') return undefined;
  if (isTripDate(value)) return value;
  errors.push('invalid-date');
  return undefined;
};

function checkStop(raw: unknown): TripStop | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const s = raw as Record<string, unknown>;
  if (typeof s.id !== 'string' || !s.id) return undefined;
  const code = typeof s.countryCode === 'string' ? s.countryCode.toUpperCase() : '';
  if (!isMarkable(code)) return undefined;
  const errors: TripError[] = [];
  const arrival = optionalDate(s.arrival, errors);
  const departure = optionalDate(s.departure, errors);
  if (errors.length || (arrival && departure && departure < arrival)) return undefined;
  const place = line(s.place);
  if (length(place) > STOP_PLACE_MAX_LENGTH) return undefined;
  const transport = TRANSPORT_KINDS.find((k) => k === s.transport);
  if (s.transport !== undefined && !transport) return undefined;
  return {
    id: s.id,
    countryCode: code,
    ...(place ? { place } : {}),
    ...(arrival ? { arrival } : {}),
    ...(departure ? { departure } : {}),
    ...(transport ? { transport } : {}),
  };
}

function checkFlight(raw: unknown): Flight | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const f = raw as Record<string, unknown>;
  if (typeof f.id !== 'string' || !f.id) return undefined;
  const from = typeof f.from === 'string' ? f.from.toUpperCase() : '';
  const to = typeof f.to === 'string' ? f.to.toUpperCase() : '';
  if (!IATA.test(from) || !IATA.test(to) || from === to) return undefined;
  const errors: TripError[] = [];
  const date = optionalDate(f.date, errors);
  if (errors.length) return undefined;
  const number = line(f.flightNumber).toUpperCase().replace(/\s/g, '');
  if (number && (length(number) > FLIGHT_NUMBER_MAX_LENGTH || !/^[A-Z0-9]+$/.test(number))) {
    return undefined;
  }
  const airline = line(f.airline);
  const terminal = line(f.terminal);
  const gate = line(f.gate);
  if (length(airline) > AIRLINE_MAX_LENGTH) return undefined;
  if (length(terminal) > GATE_MAX_LENGTH || length(gate) > GATE_MAX_LENGTH) return undefined;
  const seat = line(f.seat).toUpperCase().replace(/\s/g, '');
  const pnr = line(f.pnr).toUpperCase().replace(/\s/g, '');
  if (length(seat) > SEAT_MAX_LENGTH) return undefined;
  if (pnr && (length(pnr) > PNR_MAX_LENGTH || !/^[A-Z0-9]+$/.test(pnr))) return undefined;
  const departTime = optionalTime(f.departTime);
  const arriveTime = optionalTime(f.arriveTime);
  if (departTime === null || arriveTime === null) return undefined;
  return {
    id: f.id,
    from,
    to,
    ...(date ? { date } : {}),
    ...(number ? { flightNumber: number } : {}),
    ...(airline ? { airline } : {}),
    ...(departTime ? { departTime } : {}),
    ...(arriveTime ? { arriveTime } : {}),
    ...(terminal ? { terminal } : {}),
    ...(gate ? { gate } : {}),
    ...(seat ? { seat } : {}),
    ...(pnr ? { pnr } : {}),
  };
}

/** "HH:MM", undefined when empty, null when malformed. */
function optionalTime(value: unknown): string | undefined | null {
  if (value === undefined || value === '') return undefined;
  return typeof value === 'string' && TIME.test(value) ? value : null;
}

function checkChecklistItem(raw: unknown): ChecklistItem | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const c = raw as Record<string, unknown>;
  if (typeof c.id !== 'string' || !c.id) return undefined;
  const text = line(c.text);
  if (!text || length(text) > CHECKLIST_TEXT_MAX_LENGTH) return undefined;
  const category = CHECKLIST_CATEGORIES.find((k) => k === c.category);
  if (!category) return undefined;
  const note = line(c.note);
  if (length(note) > CHECKLIST_NOTE_MAX_LENGTH) return undefined;
  const errors: TripError[] = [];
  const due = optionalDate(c.due, errors);
  if (errors.length) return undefined;
  return {
    id: c.id,
    text,
    done: c.done === true,
    category,
    ...(due ? { due } : {}),
    ...(note ? { note } : {}),
  };
}

function checkReservation(raw: unknown): Reservation | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || !r.id) return undefined;
  const kind = RESERVATION_KINDS.find((k) => k === r.kind);
  if (!kind) return undefined;
  const name = line(r.name);
  if (!name || length(name) > RESERVATION_NAME_MAX_LENGTH) return undefined;
  const address = line(r.address);
  const confirmation = line(r.confirmation);
  const note = line(r.note);
  if (
    length(address) > RESERVATION_ADDRESS_MAX_LENGTH ||
    length(confirmation) > RESERVATION_CONFIRMATION_MAX_LENGTH ||
    length(note) > RESERVATION_NOTE_MAX_LENGTH
  )
    return undefined;
  const errors: TripError[] = [];
  const checkIn = optionalDate(r.checkIn, errors);
  const checkOut = optionalDate(r.checkOut, errors);
  const cancelBy = optionalDate(r.cancelBy, errors);
  if (errors.length || (checkIn && checkOut && checkOut < checkIn)) return undefined;
  const checkInTime = optionalTime(r.checkInTime);
  const checkOutTime = optionalTime(r.checkOutTime);
  if (checkInTime === null || checkOutTime === null) return undefined;
  const stopId = typeof r.stopId === 'string' && r.stopId ? r.stopId : undefined;
  return {
    id: r.id,
    kind,
    name,
    ...(stopId ? { stopId } : {}),
    ...(address ? { address } : {}),
    ...(checkIn ? { checkIn } : {}),
    ...(checkInTime ? { checkInTime } : {}),
    ...(checkOut ? { checkOut } : {}),
    ...(checkOutTime ? { checkOutTime } : {}),
    ...(confirmation ? { confirmation } : {}),
    ...(cancelBy ? { cancelBy } : {}),
    ...(note ? { note } : {}),
  };
}

function checkExpense(raw: unknown): Expense | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const e = raw as Record<string, unknown>;
  if (typeof e.id !== 'string' || !e.id) return undefined;
  if (typeof e.amount !== 'number' || !Number.isFinite(e.amount) || e.amount <= 0) return undefined;
  if (e.amount > 1e12) return undefined;
  const currency = typeof e.currency === 'string' ? e.currency.toUpperCase() : '';
  if (!CURRENCY.test(currency)) return undefined;
  const category = EXPENSE_CATEGORIES.find((c) => c === e.category);
  if (!category) return undefined;
  const note = line(e.note);
  if (length(note) > EXPENSE_NOTE_MAX_LENGTH) return undefined;
  const errors: TripError[] = [];
  const date = optionalDate(e.date, errors);
  if (errors.length) return undefined;
  return {
    id: e.id,
    amount: Math.round(e.amount * 100) / 100,
    currency,
    category,
    ...(note ? { note } : {}),
    ...(date ? { date } : {}),
  };
}

/** Checks and cleans a whole trip, e.g. from storage (§4). */
export function checkTrip(input: unknown): TripCheck {
  if (typeof input !== 'object' || input === null) return { ok: false, errors: ['not-an-object'] };
  const raw = input as Record<string, unknown>;
  const errors: TripError[] = [];
  if (typeof raw.id !== 'string' || !raw.id) errors.push('invalid-id');
  const title = line(raw.title);
  if (!title) errors.push('empty-title');
  else if (length(title) > TRIP_TITLE_MAX_LENGTH) errors.push('title-too-long');
  const start = optionalDate(raw.start, errors);
  const end = optionalDate(raw.end, errors);
  if (start && end && end < start) errors.push('end-before-start');

  const list = <T>(
    value: unknown,
    check: (x: unknown) => T | undefined,
    max: number,
    bad: TripError,
    many: TripError,
  ): T[] => {
    if (value === undefined) return [];
    if (!Array.isArray(value)) {
      errors.push(bad);
      return [];
    }
    if (value.length > max) errors.push(many);
    const out: T[] = [];
    for (const item of value) {
      const clean = check(item);
      if (clean) out.push(clean);
      else errors.push(bad);
    }
    return out;
  };
  const stops = list(raw.stops, checkStop, STOPS_MAX, 'invalid-stop', 'too-many-stops');
  const flights = list(raw.flights, checkFlight, FLIGHTS_MAX, 'invalid-flight', 'too-many-flights');
  const expenses = list(
    raw.expenses,
    checkExpense,
    EXPENSES_MAX,
    'invalid-expense',
    'too-many-expenses',
  );
  const checklist = list(
    raw.checklist,
    checkChecklistItem,
    CHECKLIST_MAX,
    'invalid-checklist',
    'too-many-checklist',
  );
  // A reservation pointing at a stop that no longer exists keeps its data, without the stop.
  const stopIds = new Set(stops.map((st) => st.id));
  const reservations = list(
    raw.reservations,
    checkReservation,
    RESERVATIONS_MAX,
    'invalid-reservation',
    'too-many-reservations',
  ).map((res) => {
    if (!res.stopId || stopIds.has(res.stopId)) return res;
    const rest = { ...res };
    delete rest.stopId;
    return rest;
  });
  if (typeof raw.createdAt !== 'string' || !ISO_TIME.test(raw.createdAt)) {
    errors.push('invalid-created-at');
  }
  if (typeof raw.updatedAt !== 'string' || !ISO_TIME.test(raw.updatedAt)) {
    errors.push('invalid-updated-at');
  }
  if (errors.length) return { ok: false, errors: [...new Set(errors)] };
  return {
    ok: true,
    trip: {
      id: raw.id as string,
      title,
      ...(start ? { start } : {}),
      ...(end ? { end } : {}),
      stops,
      flights,
      expenses,
      ...(checklist.length ? { checklist } : {}),
      ...(reservations.length ? { reservations } : {}),
      createdAt: raw.createdAt as string,
      updatedAt: raw.updatedAt as string,
    },
  };
}

/** A new trip; the title defaults to the first stop's country name, given by the caller. */
export function newTrip(
  id: string,
  input: Partial<Pick<Trip, 'title' | 'start' | 'end' | 'stops'>> & { title: string },
  now: Date,
): TripCheck {
  const at = now.toISOString();
  return checkTrip({
    flights: [],
    expenses: [],
    stops: [],
    ...input,
    id,
    createdAt: at,
    updatedAt: at,
  });
}

/** The trip with changes; id and createdAt stay, updatedAt moves. */
export function editTrip(
  trip: Trip,
  changes: Partial<Omit<Trip, 'id' | 'createdAt' | 'updatedAt'>>,
  now: Date,
): TripCheck {
  return checkTrip({
    ...trip,
    ...changes,
    id: trip.id,
    createdAt: trip.createdAt,
    updatedAt: now.toISOString(),
  });
}

export type TripStatus = 'upcoming' | 'ongoing' | 'past' | 'undated';

/** "YYYY-MM-DD" for a moment, in the user's local calendar. */
export function localDay(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The dates the trip spans: its own, or else its stops' (§4). */
export function tripSpan(trip: Trip): { start?: string; end?: string } {
  // Without its own dates, a trip spans its stops' and flights' dates (2026-12-08: a trip with a
  // dated flight showed as "Tarihsiz").
  const days = [
    ...trip.stops.flatMap((s) => [s.arrival, s.departure]),
    ...trip.flights.map((f) => f.date),
  ].filter(Boolean) as string[];
  const start = trip.start ?? [...days].sort()[0];
  const end = trip.end ?? [...days].sort().at(-1) ?? start;
  return { ...(start ? { start } : {}), ...(end ? { end } : {}) };
}

/** Upcoming, ongoing, past or undated, from the dates and today ("YYYY-MM-DD"). */
export function tripStatus(trip: Trip, today: string): TripStatus {
  const { start, end } = tripSpan(trip);
  if (!start) return 'undated';
  if (start > today) return 'upcoming';
  if ((end ?? start) < today) return 'past';
  return 'ongoing';
}

/** Whole days from `today` to `date` (both "YYYY-MM-DD"); negative when it has passed. */
export function daysBetween(today: string, date: string): number {
  const ms = (d: string) => {
    const [y, m, day] = d.split('-').map(Number);
    return Date.UTC(y ?? 0, (m ?? 1) - 1, day ?? 1);
  };
  return Math.round((ms(date) - ms(today)) / 86_400_000);
}

/** Days away, counting both ends ("3–5 Mayıs" is 3 days); undefined without dates. */
export function tripDays(trip: Trip): number | undefined {
  const { start, end } = tripSpan(trip);
  if (!start) return undefined;
  return daysBetween(start, end ?? start) + 1;
}

/**
 * The tab's order (§5.1): upcoming and ongoing, soonest first; then past, newest first; then
 * undated, newest written first.
 */
export function sortTrips(trips: readonly Trip[], today: string): Trip[] {
  const rank = (t: Trip) => {
    const s = tripStatus(t, today);
    return s === 'ongoing' ? 0 : s === 'upcoming' ? 1 : s === 'past' ? 2 : 3;
  };
  return [...trips].sort((a, b) => {
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    const sa = tripSpan(a).start ?? '';
    const sb = tripSpan(b).start ?? '';
    if (ra <= 1) return sa.localeCompare(sb);
    if (ra === 2) return sb.localeCompare(sa);
    return b.createdAt.localeCompare(a.createdAt);
  });
}

/** Past trips by the year they started, newest year first (§5.1 timeline). */
export function pastTripsByYear(trips: readonly Trip[], today: string): [number, Trip[]][] {
  const byYear = new Map<number, Trip[]>();
  for (const trip of sortTrips(trips, today)) {
    if (tripStatus(trip, today) !== 'past') continue;
    const year = Number((tripSpan(trip).start ?? '').slice(0, 4));
    byYear.set(year, [...(byYear.get(year) ?? []), trip]);
  }
  return [...byYear.entries()].sort((a, b) => b[0] - a[0]);
}

/** The trip's countries in stop order, each once. */
export function tripCountries(trip: Trip): CountryCode[] {
  return [...new Set(trip.stops.map((s) => s.countryCode))];
}

/** The trip's countries the user has not marked visited or lived (§5.2 "Gittim" offer). */
export function countriesToMark(trip: Trip, marks: readonly CountryMark[]): CountryCode[] {
  const been = new Set(
    marks.filter((m) => m.status === 'visited' || m.status === 'lived').map((m) => m.countryCode),
  );
  return tripCountries(trip).filter((code) => !been.has(code));
}

/** Totals per currency and per category, as entered (§5.6). */
export function expenseTotals(expenses: readonly Expense[]): {
  byCurrency: Record<string, number>;
  byCategory: Partial<Record<ExpenseCategory, Record<string, number>>>;
} {
  const byCurrency: Record<string, number> = {};
  const byCategory: Partial<Record<ExpenseCategory, Record<string, number>>> = {};
  for (const e of expenses) {
    byCurrency[e.currency] = (byCurrency[e.currency] ?? 0) + e.amount;
    const cat = (byCategory[e.category] ??= {});
    cat[e.currency] = (cat[e.currency] ?? 0) + e.amount;
  }
  return { byCurrency, byCategory };
}

/** ECB reference rates: units of each currency for one euro, and the day they are for (§5.6). */
export interface Rates {
  date: string;
  /** Units per 1 EUR; EUR itself is 1. */
  perEuro: Record<string, number>;
}

/**
 * The ECB rates with gaps filled from a second source (2026-12-08: the ECB publishes about 30
 * currencies, so e.g. MVR could not be converted). A currency the ECB has keeps the ECB rate;
 * the date stays the ECB's. With no ECB rates, the second source is used as it is.
 */
export function mergeRates(
  primary: Rates | undefined,
  extra: Rates | undefined,
): Rates | undefined {
  if (!primary) return extra;
  if (!extra) return primary;
  return { date: primary.date, perEuro: { ...extra.perEuro, ...primary.perEuro } };
}

/** The amount in another currency, or undefined when either currency has no rate. */
export function convert(
  amount: number,
  from: string,
  to: string,
  rates: Rates,
): number | undefined {
  if (from === to) return amount;
  const rate = (c: string) => (c === 'EUR' ? 1 : rates.perEuro[c]);
  const a = rate(from);
  const b = rate(to);
  if (!a || !b) return undefined;
  return (amount / a) * b;
}

/**
 * The total in the home currency, and the currencies that could not be converted (shown as
 * entered, with a note).
 */
export function totalIn(
  expenses: readonly Expense[],
  home: string,
  rates: Rates | undefined,
): { total: number; missing: string[] } {
  let total = 0;
  const missing = new Set<string>();
  for (const e of expenses) {
    const value = rates
      ? convert(e.amount, e.currency, home, rates)
      : e.currency === home
        ? e.amount
        : undefined;
    if (value === undefined) missing.add(e.currency);
    else total += value;
  }
  return { total, missing: [...missing].sort() };
}
export * from './calendar';
export * from './auto';
export * from './from-route';
export * from './documents';

/**
 * The memories that belong to a trip (Phase 3 spec §5.2), newest first:
 * - those written in it (`tripId`, 2026-12-10: memories are written in trips);
 * - older memories without a trip: matched by country and date ("2025" or "2025-04" within the
 *   trip). An undated trip takes its countries' older memories that no dated trip in `allTrips`
 *   claims; without `allTrips` it takes none.
 */
export function memoriesOfTrip(
  trip: Trip,
  memories: readonly Postcard[],
  allTrips?: readonly Trip[],
): Postcard[] {
  const known = allTrips ? new Set(allTrips.map((t) => t.id)) : undefined;
  return sortPostcards(
    memories.filter((m) =>
      m.tripId && (!known || known.has(m.tripId))
        ? m.tripId === trip.id
        : byDate(trip, m, allTrips),
    ),
  );
}

/** An older memory (no trip) matched to a trip by country and date. */
function byDate(trip: Trip, m: Postcard, allTrips?: readonly Trip[]): boolean {
  const { start, end } = tripSpan(trip);
  if (!tripCountries(trip).includes(m.countryCode)) return false;
  if (!start) {
    if (!allTrips) return false;
    return !allTrips.some((t) => t.id !== trip.id && tripSpan(t).start && byDate(t, m));
  }
  if (!m.date) return false;
  const from = start.slice(0, m.date.length);
  const to = (end ?? start).slice(0, m.date.length);
  return m.date >= from && m.date <= to;
}

/** The memories written in a trip, which go with it when it is deleted (2026-12-10). */
export function memoriesWrittenIn(trip: Trip, memories: readonly Postcard[]): Postcard[] {
  return memories.filter((m) => m.tripId === trip.id);
}

/**
 * The trip a memory belongs to (2026-12-10: memories are written in trips; the country page
 * shows which trip each one is from): the trip it was written in; for an older memory, the dated
 * trip whose countries and dates it matches, or else an undated trip of its country.
 */
export function tripOfMemory(memory: Postcard, trips: readonly Trip[]): Trip | undefined {
  const written = memory.tripId ? trips.find((t) => t.id === memory.tripId) : undefined;
  if (written) return written;
  return (
    trips.find((t) => tripSpan(t).start && memoriesOfTrip(t, [memory]).length > 0) ??
    trips.find((t) => !tripSpan(t).start && tripCountries(t).includes(memory.countryCode))
  );
}

/** One row of a trip's route: a stop (with its place in the stop order) or a flight. */
export type RouteEntry =
  { kind: 'stop'; stop: TripStop; index: number } | { kind: 'flight'; flight: Flight };

/**
 * The trip's route as one timeline (2026-12-08 design): the stops in the user's order, each dated
 * flight placed before the first stop that starts on or after its day (you fly, then arrive).
 * Flights after the last stop's arrival, like the way home, come last; undated flights after them.
 * Stops without dates never move a flight, except the first one, which starts with the trip.
 */
export function tripRoute(trip: Trip): RouteEntry[] {
  const flights = trip.flights
    .map((flight, order) => ({ flight, order }))
    .sort((a, b) => {
      if (a.flight.date && b.flight.date && a.flight.date !== b.flight.date)
        return a.flight.date < b.flight.date ? -1 : 1;
      if (Boolean(a.flight.date) !== Boolean(b.flight.date)) return a.flight.date ? -1 : 1;
      return a.order - b.order;
    })
    .map((f) => f.flight);
  const route: RouteEntry[] = [];
  let next = 0;
  trip.stops.forEach((stop, index) => {
    // A first stop without its own dates starts with the trip (2026-12-08: the flight out showed
    // under it).
    const arrival = stop.arrival ?? (index === 0 ? trip.start : undefined);
    while (next < flights.length) {
      const date = flights[next]?.date;
      if (!date || !arrival || arrival < date) break;
      route.push({ kind: 'flight', flight: flights[next] as Flight });
      next += 1;
    }
    route.push({ kind: 'stop', stop, index });
  });
  for (; next < flights.length; next += 1)
    route.push({ kind: 'flight', flight: flights[next] as Flight });
  return route;
}

/**
 * The flight that brings the traveller to each stop (2026-12-10 trip page design): the last
 * flight before it in the route. Keyed by the stop's id; stops reached otherwise are missing.
 */
export function stopArrivals(trip: Trip): Map<string, Flight> {
  const found = new Map<string, Flight>();
  let last: Flight | undefined;
  for (const entry of tripRoute(trip)) {
    if (entry.kind === 'flight') last = entry.flight;
    else {
      if (last) found.set(entry.stop.id, last);
      last = undefined;
    }
  }
  return found;
}

/**
 * The airports of a trip's flights in route order, without repeating a connection:
 * IST→LIS, LIS→OPO, OPO→IST gives ["IST", "LIS", "OPO", "IST"]; a gap starts a new leg
 * (IST→LIS, VGO→IST gives ["IST", "LIS", "VGO", "IST"]). Empty without flights.
 */
export function tripAirports(trip: Trip): string[] {
  const chain: string[] = [];
  for (const entry of tripRoute(trip)) {
    if (entry.kind !== 'flight') continue;
    if (chain.at(-1) !== entry.flight.from) chain.push(entry.flight.from);
    chain.push(entry.flight.to);
  }
  return chain;
}

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

/** The season of a day "YYYY-MM-DD" in the northern hemisphere's calendar (for the timeline). */
export function seasonOf(day: string): Season {
  const month = Number(day.slice(5, 7));
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}
