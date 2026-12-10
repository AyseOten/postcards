import {
  mergeRates,
  checkTrip,
  convert,
  countriesToMark,
  daysBetween,
  editTrip,
  expenseTotals,
  isTripDate,
  memoriesOfTrip,
  memoriesWrittenIn,
  tripOfMemory,
  seasonOf,
  newTrip,
  pastTripsByYear,
  sortTrips,
  totalIn,
  tripAirports,
  stopArrivals,
  tripRoute,
  tripDays,
  tripSpan,
  tripStatus,
  type Trip,
} from './index';

const now = new Date('2026-12-07T10:00:00.000Z');
const trip = (extra: Partial<Trip> = {}): Trip => ({
  id: 't1',
  title: 'Japonya',
  stops: [],
  flights: [],
  expenses: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});

describe('trip checks (Phase 3 spec §4)', () => {
  it('accepts a full trip and cleans it', () => {
    const result = checkTrip(
      trip({
        title: '  Japonya   turu ',
        start: '2026-04-01',
        end: '2026-04-12',
        stops: [{ id: 's1', countryCode: 'jp', place: ' Kyoto, Nara ', transport: 'flight' }],
        flights: [{ id: 'f1', from: 'ist', to: 'hnd', date: '2026-04-01', flightNumber: 'tk 198' }],
        expenses: [
          { id: 'e1', amount: 12000.456, currency: 'jpy', category: 'food', note: 'Ramen' },
        ],
      }),
    );
    expect(result.ok && result.trip).toMatchObject({
      title: 'Japonya turu',
      stops: [{ countryCode: 'JP', place: 'Kyoto, Nara', transport: 'flight' }],
      flights: [{ from: 'IST', to: 'HND', flightNumber: 'TK198' }],
      expenses: [{ amount: 12000.46, currency: 'JPY', category: 'food' }],
    });
  });

  it('rejects bad dates, an end before the start, unknown countries and bad flights', () => {
    expect(isTripDate('2026-02-30')).toBe(false);
    expect(checkTrip(trip({ start: '2026-04-10', end: '2026-04-01' }))).toMatchObject({
      ok: false,
      errors: ['end-before-start'],
    });
    expect(checkTrip(trip({ stops: [{ id: 's', countryCode: 'ZZ' }] }))).toMatchObject({
      ok: false,
      errors: ['invalid-stop'],
    });
    expect(checkTrip(trip({ flights: [{ id: 'f', from: 'IST', to: 'IST' }] }))).toMatchObject({
      ok: false,
      errors: ['invalid-flight'],
    });
    expect(
      checkTrip(trip({ expenses: [{ id: 'e', amount: -5, currency: 'EUR', category: 'food' }] })),
    ).toMatchObject({ ok: false, errors: ['invalid-expense'] });
    expect(checkTrip(trip({ title: '  ' }))).toMatchObject({ ok: false, errors: ['empty-title'] });
  });

  it('makes and edits trips, keeping id and createdAt', () => {
    const made = newTrip('t9', { title: 'İtalya', start: '2025-06-01' }, now);
    expect(made.ok && made.trip.createdAt).toBe(now.toISOString());
    if (!made.ok) return;
    const later = new Date('2026-12-08T00:00:00.000Z');
    const edited = editTrip(made.trip, { end: '2025-06-10' }, later);
    expect(edited.ok && edited.trip).toMatchObject({
      id: 't9',
      createdAt: now.toISOString(),
      updatedAt: later.toISOString(),
      end: '2025-06-10',
    });
  });
});

describe('status, countdown and order (Phase 3 spec §5.1, §5.4)', () => {
  const today = '2026-12-07';

  it('follows the dates, or the stops when the trip has none', () => {
    expect(tripStatus(trip({ start: '2026-12-20' }), today)).toBe('upcoming');
    expect(tripStatus(trip({ start: '2026-12-01', end: '2026-12-09' }), today)).toBe('ongoing');
    expect(tripStatus(trip({ start: '2026-11-01', end: '2026-11-05' }), today)).toBe('past');
    expect(tripStatus(trip(), today)).toBe('undated');
    expect(
      tripStatus(trip({ stops: [{ id: 's', countryCode: 'JP', arrival: '2025-01-02' }] }), today),
    ).toBe('past');
  });

  it('counts days to go and days away', () => {
    expect(daysBetween(today, '2026-12-20')).toBe(13);
    expect(daysBetween(today, '2026-12-07')).toBe(0);
    expect(tripDays(trip({ start: '2026-05-03', end: '2026-05-05' }))).toBe(3);
    expect(tripDays(trip())).toBeUndefined();
  });

  it('puts ongoing and upcoming first (soonest first), then past (newest), then undated', () => {
    const list = [
      trip({ id: 'past-old', start: '2024-03-01' }),
      trip({ id: 'undated' }),
      trip({ id: 'soon', start: '2026-12-20' }),
      trip({ id: 'later', start: '2027-02-01' }),
      trip({ id: 'now', start: '2026-12-05', end: '2026-12-10' }),
      trip({ id: 'past-new', start: '2026-10-01' }),
    ];
    expect(sortTrips(list, today).map((t) => t.id)).toEqual([
      'now',
      'soon',
      'later',
      'past-new',
      'past-old',
      'undated',
    ]);
    expect(
      pastTripsByYear(list, today).map(([year, trips]) => [year, trips.map((t) => t.id)]),
    ).toEqual([
      [2026, ['past-new']],
      [2024, ['past-old']],
    ]);
  });

  it('offers only the countries not yet visited or lived', () => {
    const t = trip({
      stops: [
        { id: 'a', countryCode: 'JP' },
        { id: 'b', countryCode: 'KR' },
        { id: 'c', countryCode: 'JP' },
      ],
    });
    expect(
      countriesToMark(t, [
        { countryCode: 'JP', status: 'visited', createdAt: '2026-01-01T00:00:00Z' },
      ]),
    ).toEqual(['KR']);
  });
});

describe('spending (Phase 3 spec §5.6)', () => {
  const rates = { date: '2026-12-05', perEuro: { JPY: 160, TRY: 36, USD: 1.1 } };
  const expenses = [
    { id: '1', amount: 16000, currency: 'JPY', category: 'food' as const },
    { id: '2', amount: 100, currency: 'EUR', category: 'stay' as const },
    { id: '3', amount: 50, currency: 'XYZ', category: 'other' as const },
  ];

  it('totals by currency and category as entered', () => {
    const totals = expenseTotals(expenses);
    expect(totals.byCurrency).toEqual({ JPY: 16000, EUR: 100, XYZ: 50 });
    expect(totals.byCategory.food).toEqual({ JPY: 16000 });
  });

  it('converts through the euro and names currencies it cannot convert', () => {
    expect(convert(16000, 'JPY', 'TRY', rates)).toBeCloseTo(3600);
    expect(convert(1, 'XYZ', 'TRY', rates)).toBeUndefined();
    const home = totalIn(expenses, 'TRY', rates);
    expect(home.total).toBeCloseTo(3600 + 3600);
    expect(home.missing).toEqual(['XYZ']);
    expect(totalIn(expenses, 'EUR', undefined)).toEqual({ total: 100, missing: ['JPY', 'XYZ'] });
  });
});

describe('memories and seasons for the timeline (Phase 3 spec §5.1, §5.2)', () => {
  const at = '2026-01-01T00:00:00.000Z';
  it('keeps the memories of the trip’s countries within its dates', () => {
    const t = trip({
      start: '2025-04-01',
      end: '2025-04-10',
      stops: [{ id: 'a', countryCode: 'JP' }],
    });
    const memories = [
      {
        id: 'in',
        countryCode: 'JP',
        date: '2025-04',
        text: 'Sakura',
        createdAt: at,
        updatedAt: at,
      },
      { id: 'year', countryCode: 'JP', date: '2025', text: 'Yıl', createdAt: at, updatedAt: at },
      { id: 'old', countryCode: 'JP', date: '2019', text: 'Eski', createdAt: at, updatedAt: at },
      {
        id: 'other',
        countryCode: 'KR',
        date: '2025-04',
        text: 'Seul',
        createdAt: at,
        updatedAt: at,
      },
    ];
    expect(memoriesOfTrip(t, memories).map((m) => m.id)).toEqual(['in', 'year']);
    expect(memoriesOfTrip(trip(), memories)).toEqual([]);
  });

  it('gives an undated trip the memories of its countries that no dated trip claims', () => {
    const memory = (id: string, countryCode: string, date?: string) => ({
      id,
      countryCode,
      ...(date ? { date } : {}),
      text: id,
      createdAt: at,
      updatedAt: at,
    });
    const undated = trip({ id: 'us', title: 'ABD', stops: [{ id: 'a', countryCode: 'US' }] });
    const dated = trip({
      id: 'ny',
      title: 'New York',
      start: '2024-05-01',
      end: '2024-05-08',
      stops: [{ id: 'b', countryCode: 'US' }],
    });
    const memories = [
      memory('free', 'US', '2019'),
      memory('nodate', 'US'),
      memory('ny', 'US', '2024-05'),
      memory('other', 'CA', '2019'),
    ];
    const ids = (list: { id: string }[]) => list.map((m) => m.id).sort();
    expect(ids(memoriesOfTrip(undated, memories, [undated, dated]))).toEqual(['free', 'nodate']);
    // The dated trip keeps its own; without the list of trips nothing changes (old callers).
    expect(ids(memoriesOfTrip(dated, memories, [undated, dated]))).toEqual(['ny']);
    expect(memoriesOfTrip(undated, memories)).toEqual([]);
  });

  it('finds the trip a memory belongs to', () => {
    const memory = (countryCode: string, date?: string) => ({
      id: `${countryCode}-${date ?? 'none'}`,
      countryCode,
      ...(date ? { date } : {}),
      text: 'x',
      createdAt: at,
      updatedAt: at,
    });
    const undated = trip({ id: 'us', title: 'ABD', stops: [{ id: 'a', countryCode: 'US' }] });
    const ny = trip({
      id: 'ny',
      title: 'New York',
      start: '2024-05-01',
      end: '2024-05-08',
      stops: [{ id: 'b', countryCode: 'US' }],
    });
    const soon = trip({
      id: 'soon',
      title: 'Kaliforniya',
      start: '2099-01-01',
      stops: [{ id: 'c', countryCode: 'US' }],
    });
    const all = [undated, ny, soon];
    expect(tripOfMemory(memory('US', '2024-05'), all)?.id).toBe('ny');
    expect(tripOfMemory(memory('US', '2019'), all)?.id).toBe('us');
    expect(tripOfMemory(memory('CA', '2019'), all)).toBeUndefined();
  });

  it('keeps a memory in the trip it was written in, whatever its date (2026-12-10)', () => {
    const written = {
      id: 'w',
      countryCode: 'US',
      date: '2019',
      text: 'x',
      tripId: 'us',
      createdAt: at,
      updatedAt: at,
    };
    const undated = trip({ id: 'us', title: 'ABD', stops: [{ id: 'a', countryCode: 'US' }] });
    // Dates added later to the trip do not move the memory out of it.
    const dated = { ...undated, start: '2024-05-01', end: '2024-05-08' };
    const other = trip({
      id: 'ny',
      start: '2019-01-01',
      end: '2019-12-31',
      stops: [{ id: 'b', countryCode: 'US' }],
    });
    expect(memoriesOfTrip(undated, [written], [undated, other]).map((m) => m.id)).toEqual(['w']);
    expect(memoriesOfTrip(dated, [written], [dated, other]).map((m) => m.id)).toEqual(['w']);
    expect(memoriesOfTrip(other, [written], [dated, other])).toEqual([]);
    expect(tripOfMemory(written, [dated, other])?.id).toBe('us');
    expect(memoriesWrittenIn(dated, [written]).map((m) => m.id)).toEqual(['w']);
  });

  it('names the season of a day', () => {
    expect(
      ['2025-01-10', '2025-04-01', '2025-07-01', '2025-10-01', '2025-12-25'].map(seasonOf),
    ).toEqual(['winter', 'spring', 'summer', 'autumn', 'winter']);
  });
});

describe('tripRoute: stops and flights as one timeline (2026-12-08 design)', () => {
  const base = {
    id: 't',
    title: 'Rota',
    expenses: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  const kinds = (t: Parameters<typeof tripRoute>[0]) =>
    tripRoute(t).map((e) => (e.kind === 'stop' ? e.stop.id : e.flight.id));

  it('puts the flight out before the stop it lands at, and the way home last', () => {
    expect(
      kinds({
        ...base,
        stops: [{ id: 'mv', countryCode: 'MV', arrival: '2027-03-12', departure: '2027-03-19' }],
        flights: [
          { id: 'home', from: 'MLE', to: 'IST', date: '2027-03-19' },
          { id: 'out', from: 'IST', to: 'MLE', date: '2027-03-12' },
        ],
      }),
    ).toEqual(['out', 'mv', 'home']);
  });

  it('threads flights between several stops by day, keeping the stop order', () => {
    expect(
      kinds({
        ...base,
        stops: [
          { id: 'jp', countryCode: 'JP', arrival: '2027-04-01' },
          { id: 'kr', countryCode: 'KR', arrival: '2027-04-08' },
        ],
        flights: [
          { id: 'jp-kr', from: 'HND', to: 'ICN', date: '2027-04-08' },
          { id: 'out', from: 'IST', to: 'HND', date: '2027-03-31' },
        ],
      }),
    ).toEqual(['out', 'jp', 'jp-kr', 'kr']);
  });

  it('keeps undated stops in place and puts undated flights at the end', () => {
    expect(
      kinds({
        ...base,
        stops: [
          { id: 'a', countryCode: 'JP' },
          { id: 'b', countryCode: 'KR', arrival: '2027-04-08' },
        ],
        flights: [
          { id: 'later', from: 'ICN', to: 'IST' },
          { id: 'dated', from: 'HND', to: 'ICN', date: '2027-04-08' },
        ],
      }),
    ).toEqual(['a', 'dated', 'b', 'later']);
    expect(tripRoute({ ...base, stops: [], flights: [] })).toEqual([]);
  });

  it('starts an undated first stop with the trip, so the flight out comes first', () => {
    expect(
      kinds({
        ...base,
        start: '2026-12-17',
        stops: [{ id: 'mv', countryCode: 'MV' }],
        flights: [{ id: 'out', from: 'IST', to: 'MLE', date: '2026-12-17' }],
      }),
    ).toEqual(['out', 'mv']);
  });

  it('numbers stops by their place in the stop list', () => {
    const route = tripRoute({
      ...base,
      stops: [
        { id: 'a', countryCode: 'JP', arrival: '2027-04-01' },
        { id: 'b', countryCode: 'KR', arrival: '2027-04-08' },
      ],
      flights: [{ id: 'f', from: 'IST', to: 'HND', date: '2027-03-31' }],
    });
    expect(route.flatMap((e) => (e.kind === 'stop' ? [e.index] : []))).toEqual([0, 1]);
  });
});

describe('tripAirports: the route as airport codes (2026-12-08 design)', () => {
  const base = {
    id: 't',
    title: 'Rota',
    expenses: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  it('joins connecting flights and keeps a gap as a new leg', () => {
    expect(
      tripAirports({
        ...base,
        stops: [],
        flights: [
          { id: 'b', from: 'LIS', to: 'OPO', date: '2026-09-18' },
          { id: 'a', from: 'IST', to: 'LIS', date: '2026-09-14' },
        ],
      }),
    ).toEqual(['IST', 'LIS', 'OPO']);
    expect(
      tripAirports({
        ...base,
        stops: [],
        flights: [
          { id: 'a', from: 'IST', to: 'LIS', date: '2026-09-14' },
          { id: 'b', from: 'VGO', to: 'IST', date: '2026-09-21' },
        ],
      }),
    ).toEqual(['IST', 'LIS', 'VGO', 'IST']);
  });

  it('is empty without flights', () => {
    expect(tripAirports({ ...base, stops: [{ id: 's', countryCode: 'JP' }], flights: [] })).toEqual(
      [],
    );
  });
});

describe('tripSpan from flights (2026-12-08)', () => {
  it('takes the dates of the flights when the trip and its stops have none', () => {
    const t = {
      id: 't',
      title: 'Maldivler',
      stops: [{ id: 's', countryCode: 'MV' }],
      flights: [
        { id: 'out', from: 'IST', to: 'MLE', date: '2026-12-17' },
        { id: 'home', from: 'MLE', to: 'IST', date: '2026-12-24' },
      ],
      expenses: [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    expect(tripSpan(t)).toEqual({ start: '2026-12-17', end: '2026-12-24' });
    expect(tripStatus(t, '2026-12-08')).toBe('upcoming');
  });
});

describe('mergeRates: ECB first, gaps from a second source (2026-12-08)', () => {
  const ecb = { date: '2026-12-08', perEuro: { TRY: 36, USD: 1.08 } };
  const extra = { date: '2026-12-08', perEuro: { TRY: 99, MVR: 16.7, USD: 2 } };

  it('keeps the ECB rate and adds only what the ECB lacks', () => {
    expect(mergeRates(ecb, extra)).toEqual({
      date: '2026-12-08',
      perEuro: { TRY: 36, USD: 1.08, MVR: 16.7 },
    });
  });

  it('uses whichever source answered', () => {
    expect(mergeRates(undefined, extra)).toBe(extra);
    expect(mergeRates(ecb, undefined)).toBe(ecb);
    expect(mergeRates(undefined, undefined)).toBeUndefined();
  });
});

describe('stopArrivals (2026-12-10)', () => {
  it('gives each stop the flight that reaches it, and none to a stop reached by land', () => {
    const trip = {
      id: 't',
      title: 'Avrupa',
      start: '2026-05-07',
      end: '2026-05-28',
      stops: [
        { id: 'lis', countryCode: 'PT', arrival: '2026-05-07' },
        { id: 'opo', countryCode: 'PT', arrival: '2026-05-12', transport: 'train' as const },
      ],
      flights: [{ id: 'f', from: 'IST', to: 'LIS', date: '2026-05-07' }],
      expenses: [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const arrivals = stopArrivals(trip);
    expect(arrivals.get('lis')?.id).toBe('f');
    expect(arrivals.has('opo')).toBe(false);
  });
});
