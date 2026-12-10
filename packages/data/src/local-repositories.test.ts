import { noteMemoryId } from '@postcards/core';
import { MARKS_STORAGE_KEY } from './local-marks-repository';
import { createLocalRepositories } from './local-repositories';
import { syncStoreStorage } from './storage';
import { OUTBOX_STORAGE_KEY } from './sync-outbox';
import { memoryStorage } from './test-storage';

const jp = { countryCode: 'JP', status: 'visited', createdAt: '2025-05-01T00:00:00.000Z' } as const;

describe('createLocalRepositories (ADR 0035: one wiring for web and mobile)', () => {
  it('notes saves and removals in the outbox, with each account table', async () => {
    const { storage, items } = memoryStorage();
    const repos = createLocalRepositories(() => storage);
    await repos.marks.upsert(jp);
    expect(repos.outbox.pending('country_marks').JP?.op).toBe('upsert');
    expect(items.has(OUTBOX_STORAGE_KEY)).toBe(true);
    expect(JSON.parse(items.get(MARKS_STORAGE_KEY) ?? '[]')).toEqual([jp]);
    await repos.marks.remove('JP');
    expect(repos.outbox.pending('country_marks').JP?.op).toBe('remove');
  });

  it('leaves the raw stores out of the outbox (first upload, clearing the device)', async () => {
    const { storage } = memoryStorage();
    const repos = createLocalRepositories(() => storage);
    await repos.raw.marks.upsert(jp);
    expect(repos.outbox.size()).toBe(0);
    await expect(repos.marks.list()).resolves.toEqual([jp]);
  });

  it('moves old country notes into memories before the first read', async () => {
    const { storage } = memoryStorage({
      [MARKS_STORAGE_KEY]: JSON.stringify([{ ...jp, note: 'Tokyo' }]),
    });
    const repos = createLocalRepositories(() => storage);
    const memories = await repos.postcards.list();
    expect(memories.map((m) => m.id)).toEqual([noteMemoryId('JP')]);
    expect((await repos.marks.list())[0]).not.toHaveProperty('note');
  });
});

describe('syncStoreStorage (Phase 6 spec §5: the phone store behind KeyValueStorage)', () => {
  it('reads and writes through the synchronous store', async () => {
    const items = new Map<string, string>();
    const store = {
      getItemSync: (key: string) => items.get(key) ?? null,
      setItemSync: (key: string, value: string) => void items.set(key, value),
    };
    const storage = syncStoreStorage(store);
    expect(storage.getItem('k')).toBeNull();
    storage.setItem('k', 'v');
    expect(items.get('k')).toBe('v');

    const repos = createLocalRepositories(() => storage);
    await repos.marks.upsert(jp);
    await expect(createLocalRepositories(() => storage).marks.list()).resolves.toEqual([jp]);
  });
});
