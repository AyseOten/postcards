import type { CountryMark } from '../types';
import { autoTrip, firstVisitYearsFromTrips, tripDatesToFit, untouchedAutoTrip } from './auto';
import { editTrip, type Trip } from './index';

const now = new Date('2026-12-08T10:00:00.000Z');
const ids = { trip: 't1', stop: 's1' };

const trip = (extra: Partial<Trip> = {}): Trip => ({
  id: 'x',
  title: 'Japonya',
  stops: [{ id: 'a', countryCode: 'JP' }],
  flights: [],
  expenses: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});

const mark = (countryCode: string, extra: Partial<CountryMark> = {}): CountryMark => ({
  countryCode,
  status: 'visited',
  createdAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});

describe('autoTrip (2026-12-08)', () => {
  it('makes an undated one-stop trip titled with the country', () => {
    const made = autoTrip('IT', [], ids, 'İtalya', now);
    expect(made).toEqual(
      expect.objectContaining({
        id: 't1',
        title: 'İtalya',
        stops: [{ id: 's1', countryCode: 'IT' }],
        flights: [],
        expenses: [],
      }),
    );
    expect(made?.start).toBeUndefined();
  });

  it('adds nothing when a trip already has the country', () => {
    expect(autoTrip('JP', [trip()], ids, 'Japonya', now)).toBeUndefined();
  });
});

describe('untouchedAutoTrip (undo, 2026-12-08)', () => {
  it('finds the bare trip made for the country', () => {
    const made = autoTrip('IT', [], ids, 'İtalya', now) as Trip;
    expect(untouchedAutoTrip('IT', [trip(), made])).toBe(made);
  });

  it('keeps a trip the user has edited, dated or added to', () => {
    const made = autoTrip('IT', [], ids, 'İtalya', now) as Trip;
    const later = new Date('2026-12-09T00:00:00.000Z');
    const renamed = editTrip(made, { title: 'Roma' }, later);
    expect(renamed.ok && untouchedAutoTrip('IT', [renamed.trip])).toBeFalsy();
    expect(untouchedAutoTrip('IT', [{ ...made, start: '2025-05-01' }])).toBeUndefined();
    expect(
      untouchedAutoTrip('IT', [
        { ...made, stops: [...made.stops, { id: 's2', countryCode: 'FR' }] },
      ]),
    ).toBeUndefined();
  });
});

describe('firstVisitYearsFromTrips (2026-12-08)', () => {
  const today = '2026-12-08';

  it('sets the year from the earliest dated trip for a mark without one', () => {
    const trips = [
      trip({ start: '2024-04-01', end: '2024-04-10' }),
      trip({ id: 'y', start: '2019-03-01', end: '2019-03-05' }),
    ];
    expect(firstVisitYearsFromTrips(trips, [mark('JP')], today)).toEqual([
      { countryCode: 'JP', year: 2019 },
    ]);
  });

  it('moves a year earlier but never later, and ignores upcoming trips and wishes', () => {
    const trips = [trip({ start: '2018-04-01' }), trip({ id: 'z', start: '2027-01-01' })];
    expect(firstVisitYearsFromTrips(trips, [mark('JP', { firstVisitYear: 2020 })], today)).toEqual([
      { countryCode: 'JP', year: 2018 },
    ]);
    expect(firstVisitYearsFromTrips(trips, [mark('JP', { firstVisitYear: 2015 })], today)).toEqual(
      [],
    );
    expect(firstVisitYearsFromTrips([trip({ start: '2027-01-01' })], [mark('JP')], today)).toEqual(
      [],
    );
    expect(firstVisitYearsFromTrips(trips, [mark('JP', { status: 'wishlist' })], today)).toEqual(
      [],
    );
  });
});

describe('tripDatesToFit (2026-12-09)', () => {
  it('suggests the stops’ and flights’ dates when the trip’s own dates miss them', () => {
    const t = trip({
      start: '2026-12-11',
      end: '2026-12-13',
      stops: [{ id: 'a', countryCode: 'JP', arrival: '2026-12-21', departure: '2026-12-23' }],
      flights: [
        { id: 'f', from: 'IST', to: 'NRT', date: '2026-12-21' },
        { id: 'g', from: 'NRT', to: 'IST', date: '2026-12-28' },
      ],
    });
    expect(tripDatesToFit(t)).toEqual({ start: '2026-12-21', end: '2026-12-28' });
  });

  it('says nothing when everything fits, or the trip has no dates of its own', () => {
    expect(
      tripDatesToFit(
        trip({
          start: '2026-12-20',
          end: '2026-12-29',
          flights: [{ id: 'f', from: 'IST', to: 'NRT', date: '2026-12-21' }],
        }),
      ),
    ).toBeUndefined();
    expect(
      tripDatesToFit(trip({ flights: [{ id: 'f', from: 'IST', to: 'NRT', date: '2026-12-21' }] })),
    ).toBeUndefined();
  });
});
