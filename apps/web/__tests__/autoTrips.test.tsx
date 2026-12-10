import { act, renderHook } from '@testing-library/react';
import { newTrip, type Trip } from '@postcards/core';
import { LocalMarksRepository, LocalTripsRepository } from '@postcards/data';
import { useMarks } from '../components/map/useMarks';
import { useTrips } from '../components/trips/useTrips';

/** Plain in-memory storage, one per test. */
function storage() {
  const data = new Map<string, string>();
  return () => ({
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  });
}

function setup() {
  const marks = new LocalMarksRepository(storage());
  const trips = new LocalTripsRepository(storage());
  const hook = renderHook(() => useMarks(marks));
  return { marks, trips, hook };
}

describe('marking adds no trip (ADR 0032, revised 2026-12-10)', () => {
  it('marking and unmarking a country leaves no trip behind', async () => {
    const { trips, hook } = setup();
    await act(async () => hook.result.current.setStatus('IT', 'visited'));
    await act(async () => hook.result.current.setStatus('IT', 'lived'));
    await act(async () => hook.result.current.restore('IT', undefined));
    expect(await trips.list()).toEqual([]);
  });
});

describe('first-visit years follow the trips (2026-12-08)', () => {
  it('saving a dated trip sets the year of its country', async () => {
    const marks = new LocalMarksRepository(storage());
    await marks.upsert({
      countryCode: 'PT',
      status: 'visited',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    const repo = new LocalTripsRepository(storage());
    const hook = renderHook(() => useTrips(repo, marks));
    const made = newTrip(
      't',
      {
        title: 'Lizbon',
        start: '2021-05-01',
        end: '2021-05-06',
        stops: [{ id: 's', countryCode: 'PT' }],
      },
      new Date(),
    );
    await act(async () => {
      await hook.result.current.save((made as { ok: true; trip: Trip }).trip);
    });
    expect((await marks.list())[0]?.firstVisitYear).toBe(2021);
  });
});
