import type { Trip } from '@postcards/core';
import { InvalidRecordError } from './local-collection';
import { LocalTripsRepository, TRIPS_STORAGE_KEY } from './trips-repository';
import { memoryStorage, throwingStorage } from './test-storage';

const trip = (id: string, extra: Partial<Trip> = {}): Trip => ({
  id,
  title: 'Japonya',
  start: '2026-04-01',
  stops: [{ id: 's1', countryCode: 'JP' }],
  flights: [{ id: 'f1', from: 'IST', to: 'HND' }],
  expenses: [{ id: 'e1', amount: 100, currency: 'EUR', category: 'food' }],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});

describe('LocalTripsRepository (Phase 3 spec §4)', () => {
  it('stores trips and reads them back after a reload', async () => {
    const { storage, items } = memoryStorage();
    await new LocalTripsRepository(() => storage).upsert(trip('a'));
    expect(JSON.parse(items.get(TRIPS_STORAGE_KEY) ?? '[]')).toHaveLength(1);
    await expect(new LocalTripsRepository(() => storage).list()).resolves.toEqual([trip('a')]);
  });

  it('replaces a trip with the same id and removes one', async () => {
    const { storage } = memoryStorage();
    const repo = new LocalTripsRepository(() => storage);
    await repo.upsert(trip('a'));
    await repo.upsert(trip('a', { title: 'Japonya turu', updatedAt: '2026-02-01T00:00:00.000Z' }));
    expect((await repo.list()).map((t) => t.title)).toEqual(['Japonya turu']);
    await repo.remove('a');
    await expect(repo.list()).resolves.toEqual([]);
  });

  it('rejects an invalid trip and skips invalid stored ones', async () => {
    const { storage } = memoryStorage({
      [TRIPS_STORAGE_KEY]: JSON.stringify([trip('ok'), { id: 'bad', title: '' }]),
    });
    const repo = new LocalTripsRepository(() => storage);
    expect((await repo.list()).map((t) => t.id)).toEqual(['ok']);
    await expect(repo.upsert(trip('x', { end: '2026-01-01' }))).rejects.toBeInstanceOf(
      InvalidRecordError,
    );
  });

  it('returns copies, so changing one does not change the stored trip', async () => {
    const { storage } = memoryStorage();
    const repo = new LocalTripsRepository(() => storage);
    await repo.upsert(trip('a'));
    const [first] = await repo.list();
    first?.stops.push({ id: 's2', countryCode: 'KR' });
    expect((await repo.list())[0]?.stops).toHaveLength(1);
  });

  it('keeps working in memory when storage is blocked', async () => {
    const repo = new LocalTripsRepository(() => throwingStorage);
    await repo.upsert(trip('a'));
    expect(await repo.list()).toHaveLength(1);
  });
});
