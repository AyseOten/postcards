import type { Trip } from '@postcards/core';
import { createLocalRepositories } from './local-repositories';
import { AUTO_TRIPS_RETIRED_KEY, retireAutoTripsOnce } from './retire-auto-trips';
import { memoryStorage } from './test-storage';

const at = '2026-01-01T00:00:00.000Z';
const bare = (id: string, code: string, extra: Partial<Trip> = {}): Trip => ({
  id,
  title: code,
  stops: [{ id: `${id}-s`, countryCode: code }],
  flights: [],
  expenses: [],
  createdAt: at,
  updatedAt: at,
  ...extra,
});

describe('retireAutoTripsOnce (ADR 0032, revised 2026-12-10)', () => {
  it('removes the untouched automatic trips once, through the outbox', async () => {
    const { storage, items } = memoryStorage();
    const repos = createLocalRepositories(() => storage);
    await repos.raw.trips.upsert(bare('auto', 'IT'));
    await repos.raw.trips.upsert(bare('mine', 'FR', { start: '2025-04-01' }));

    await expect(retireAutoTripsOnce(repos.trips, repos.postcards, () => storage)).resolves.toBe(1);
    expect((await repos.trips.list()).map((t) => t.id)).toEqual(['mine']);
    expect(repos.outbox.pending('trips').auto?.op).toBe('remove');
    expect(items.get(AUTO_TRIPS_RETIRED_KEY)).toBe('1');

    // Never again on this device, even if such a trip comes back (another device's old app).
    await repos.raw.trips.upsert(bare('later', 'DE'));
    await expect(retireAutoTripsOnce(repos.trips, repos.postcards, () => storage)).resolves.toBe(0);
    expect((await repos.trips.list()).map((t) => t.id).sort()).toEqual(['later', 'mine']);
  });
});
