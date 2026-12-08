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
  const hook = renderHook(() => useMarks(marks, trips));
  return { marks, trips, hook };
}

describe('automatic trips from marks (2026-12-08)', () => {
  it('marking a country "Gittim" adds an undated trip for it, once', async () => {
    const { trips, hook } = setup();
    await act(async () => hook.result.current.setStatus('IT', 'visited'));
    await act(async () => hook.result.current.setStatus('IT', 'lived'));
    const list = await trips.list();
    expect(list).toHaveLength(1);
    expect(list[0]).toEqual(
      expect.objectContaining({
        title: 'İtalya',
        stops: [expect.objectContaining({ countryCode: 'IT' })],
      }),
    );
    expect(list[0]?.start).toBeUndefined();
  });

  it('adds no trip for a wish, or for a country already in a trip', async () => {
    const { trips, hook } = setup();
    const made = newTrip(
      'x',
      { title: 'Japonya', stops: [{ id: 's', countryCode: 'JP' }] },
      new Date(),
    );
    if (made.ok) await trips.upsert(made.trip);
    await act(async () => hook.result.current.setStatus('IS', 'wishlist'));
    await act(async () => hook.result.current.setStatus('JP', 'visited'));
    expect((await trips.list()).map((t) => t.id)).toEqual(['x']);
  });

  it('undoing the mark takes the untouched trip away', async () => {
    const { trips, hook } = setup();
    await act(async () => hook.result.current.setStatus('IT', 'visited'));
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
