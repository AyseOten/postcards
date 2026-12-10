import { tripCalendar, tripCalendarEvents, yearRecap } from './calendar';
import type { Trip } from './index';

const trip = (extra: Partial<Trip> = {}): Trip => ({
  id: 't1',
  title: 'Japonya, bahar; 2026',
  start: '2026-04-01',
  end: '2026-04-10',
  stops: [
    { id: 'a', countryCode: 'JP' },
    { id: 'b', countryCode: 'KR' },
  ],
  flights: [
    { id: 'f1', from: 'IST', to: 'HND', date: '2026-04-01', flightNumber: 'TK198' },
    { id: 'f2', from: 'ICN', to: 'IST' },
  ],
  expenses: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});
const options = {
  now: new Date('2026-12-07T10:00:00.000Z'),
  domain: 'postcardsfrom.world',
  countryName: (code: string) => ({ JP: 'Japonya', KR: 'Güney Kore' })[code] ?? code,
};

describe('Takvime ekle (Phase 3 spec §5.7)', () => {
  it('makes an all-day event for the trip and one for each dated flight', () => {
    const ics = tripCalendar(trip(), options) ?? '';
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics).toContain('DTSTART;VALUE=DATE:20260401\r\nDTEND;VALUE=DATE:20260411');
    expect(ics).toContain('SUMMARY:Japonya\\, bahar\\; 2026');
    expect(ics).toContain('DESCRIPTION:Japonya\\, Güney Kore');
    expect(ics).toContain('SUMMARY:IST → HND · TK198');
    // The undated flight is left out.
    expect(ics).not.toContain('ICN');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('folds long lines and has nothing for a trip without dates', () => {
    const long = tripCalendar(trip({ title: 'A'.repeat(120) }), options) ?? '';
    for (const line of long.split('\r\n')) expect([...line].length).toBeLessThanOrEqual(75);
    expect(
      tripCalendar(trip({ start: undefined, end: undefined, flights: [] }), options),
    ).toBeUndefined();
  });

  it('gives the same events to the phone, with the last day included', () => {
    expect(tripCalendarEvents(trip(), options.countryName)).toEqual([
      {
        key: 'trip-t1',
        start: '2026-04-01',
        end: '2026-04-10',
        title: 'Japonya, bahar; 2026',
        notes: 'Japonya, Güney Kore',
      },
      { key: 'flight-f1', start: '2026-04-01', end: '2026-04-01', title: 'IST → HND · TK198' },
    ]);
    expect(
      tripCalendarEvents(
        trip({ start: undefined, end: undefined, flights: [] }),
        options.countryName,
      ),
    ).toEqual([]);
  });
});

describe('yearly recap (Phase 3 spec §5.8)', () => {
  it('adds up the past trips that started that year, never upcoming ones', () => {
    const trips = [
      trip({ id: 'a', start: '2025-04-01', end: '2025-04-10' }),
      trip({
        id: 'b',
        start: '2025-09-01',
        end: '2025-09-03',
        stops: [{ id: 'x', countryCode: 'JP' }],
        flights: [],
      }),
      trip({ id: 'c', start: '2026-12-20', end: '2026-12-30' }),
    ];
    expect(yearRecap(trips, 2025, '2026-12-07')).toEqual({
      year: 2025,
      trips: 2,
      countries: ['JP', 'KR'],
      flights: 2,
      days: 13,
    });
    expect(yearRecap(trips, 2026, '2026-12-07').trips).toBe(0);
  });
});
