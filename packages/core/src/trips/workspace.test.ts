import { checklistProgress, copyChecklist, SUGGESTED_CHECKLIST } from './auto';
import { checkTrip } from './index';

const base = {
  id: 't',
  title: 'Tokyo',
  stops: [{ id: 's1', countryCode: 'JP' }],
  flights: [],
  expenses: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('trip workspace data (Phase 3.5 spec §4)', () => {
  it('keeps a checklist, reservations and the new flight fields, cleaned', () => {
    const check = checkTrip({
      ...base,
      flights: [
        {
          id: 'f',
          from: 'ist',
          to: 'HND',
          airline: '  Turkish  Airlines ',
          departTime: '01:55',
          arriveTime: '19:10',
          terminal: '1',
          gate: 'B12',
        },
      ],
      checklist: [
        { id: 'c', text: ' Pasaport ', done: true, category: 'documents', due: '2026-12-01' },
      ],
      reservations: [
        {
          id: 'r',
          kind: 'hotel',
          name: 'Shinjuku Granbell',
          stopId: 's1',
          checkIn: '2026-12-21',
          checkInTime: '15:00',
          checkOut: '2026-12-24',
          checkOutTime: '11:00',
          confirmation: 'AB12CD',
          cancelBy: '2026-12-18',
        },
      ],
    });
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    expect(check.trip.flights[0]).toEqual(
      expect.objectContaining({
        from: 'IST',
        airline: 'Turkish Airlines',
        departTime: '01:55',
        gate: 'B12',
      }),
    );
    expect(check.trip.checklist).toEqual([
      { id: 'c', text: 'Pasaport', done: true, category: 'documents', due: '2026-12-01' },
    ]);
    expect(check.trip.reservations?.[0]).toEqual(
      expect.objectContaining({ stopId: 's1', confirmation: 'AB12CD' }),
    );
  });

  it('keeps the seat and the booking code (PNR) of a flight, upper case', () => {
    const check = checkTrip({
      ...base,
      flights: [{ id: 'f', from: 'IST', to: 'NRT', seat: ' 14c ', pnr: 'xk 7p2q' }],
    });
    expect(check.ok && check.trip.flights[0]).toEqual(
      expect.objectContaining({ seat: '14C', pnr: 'XK7P2Q' }),
    );
    const bad = (f: Record<string, string>) =>
      checkTrip({ ...base, flights: [{ id: 'f', from: 'IST', to: 'NRT', ...f }] }).ok;
    expect(bad({ pnr: 'AB-12' })).toBe(false);
    expect(bad({ pnr: 'ABCDEFGHI' })).toBe(false);
    expect(bad({ seat: '123456' })).toBe(false);
  });

  it('leaves old trips as they were: no empty checklist or reservations are added', () => {
    const check = checkTrip(base);
    expect(check.ok && 'checklist' in check.trip).toBe(false);
    expect(check.ok && 'reservations' in check.trip).toBe(false);
  });

  it('rejects bad times, check-out before check-in and too many items', () => {
    expect(
      checkTrip({ ...base, flights: [{ id: 'f', from: 'IST', to: 'HND', departTime: '25:00' }] })
        .ok,
    ).toBe(false);
    expect(
      checkTrip({
        ...base,
        reservations: [
          { id: 'r', kind: 'hotel', name: 'X', checkIn: '2026-12-24', checkOut: '2026-12-21' },
        ],
      }).ok,
    ).toBe(false);
    const many = Array.from({ length: 61 }, (_, i) => ({
      id: `c${i}`,
      text: 'x',
      done: false,
      category: 'other',
    }));
    expect(checkTrip({ ...base, checklist: many })).toEqual(
      expect.objectContaining({
        ok: false,
        errors: expect.arrayContaining(['too-many-checklist']),
      }),
    );
  });

  it('keeps a reservation whose stop was removed, without the stop', () => {
    const check = checkTrip({
      ...base,
      reservations: [{ id: 'r', kind: 'hotel', name: 'X', stopId: 'gone' }],
    });
    expect(check.ok && check.trip.reservations?.[0]).toEqual({ id: 'r', kind: 'hotel', name: 'X' });
  });

  it('suggests a checklist, counts progress and copies a list unticked with new ids', () => {
    expect(SUGGESTED_CHECKLIST.map((s) => s.key)).toContain('visa');
    const items = [
      { id: 'a', text: 'Pasaport', done: true, category: 'documents' as const, due: '2026-12-01' },
      { id: 'b', text: 'eSIM', done: false, category: 'money' as const, note: 'Airalo' },
    ];
    expect(checklistProgress(items)).toEqual({ done: 1, total: 2 });
    let n = 0;
    expect(copyChecklist(items, () => `n${++n}`)).toEqual([
      { id: 'n1', text: 'Pasaport', done: false, category: 'documents' },
      { id: 'n2', text: 'eSIM', done: false, category: 'money', note: 'Airalo' },
    ]);
  });
});
