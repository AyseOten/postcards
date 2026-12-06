import type { TravelList } from '@postcards/core';
import { InvalidRecordError } from './local-collection';
import { DuplicateListError, LISTS_STORAGE_KEY, LocalListsRepository } from './lists-repository';
import { memoryStorage, throwingStorage } from './test-storage';

const buy: TravelList = {
  id: 'l1',
  countryCode: 'JP',
  kind: 'buy',
  items: [{ id: 'a', name: 'Shiseido güneş kremi', done: false }],
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};
const route: TravelList = {
  id: 'r1',
  countryCode: 'ES',
  kind: 'route',
  title: 'Endülüs',
  items: [
    { id: 'm', name: 'Madrid', days: 2, done: false },
    { id: 'g', name: 'Granada', days: 2, done: false },
  ],
  createdAt: '2026-12-02T00:00:00.000Z',
  updatedAt: '2026-12-02T00:00:00.000Z',
};
const repo = (storage = memoryStorage().storage) => new LocalListsRepository(() => storage);

describe('LocalListsRepository (Phase 2 spec §4, §5.3)', () => {
  it('stores lists under postcards.lists.v1 and keeps them after a reload', async () => {
    const { storage, items } = memoryStorage();
    await repo(storage).upsert(buy);
    await repo(storage).upsert(route);
    expect(LISTS_STORAGE_KEY).toBe('postcards.lists.v1');
    expect(JSON.parse(items.get(LISTS_STORAGE_KEY) ?? '[]')).toHaveLength(2);
    await expect(repo(storage).list()).resolves.toEqual([buy, route]);
  });

  it('replaces a list with the same id', async () => {
    const repository = repo();
    await repository.upsert(buy);
    const changed = { ...buy, items: [], updatedAt: '2026-12-03T00:00:00.000Z' };
    await repository.upsert(changed);
    await expect(repository.list()).resolves.toEqual([changed]);
  });

  it('a country has one buy list: a second one is rejected', async () => {
    const repository = repo();
    await repository.upsert(buy);
    await expect(repository.upsert({ ...buy, id: 'l2' })).rejects.toThrow(DuplicateListError);
  });

  it('a country can have several routes', async () => {
    const repository = repo();
    await repository.upsert(route);
    const north = { ...route, id: 'r2', title: 'Kuzey İspanya' };
    await repository.upsert(north);
    await expect(repository.list()).resolves.toEqual([route, north]);
  });

  it('removes a list', async () => {
    const repository = repo();
    await repository.upsert(buy);
    await repository.remove('l1');
    await expect(repository.list()).resolves.toEqual([]);
  });

  it('rejects an invalid list with the reasons', async () => {
    const bad = { ...route, title: '' };
    await expect(repo().upsert(bad)).rejects.toThrow(InvalidRecordError);
    await expect(repo().upsert(bad)).rejects.toMatchObject({ errors: ['invalid-title'] });
  });

  it('hides an older duplicate buy list found in storage, without deleting it', async () => {
    const older = { ...buy, id: 'old', updatedAt: '2026-11-01T00:00:00.000Z' };
    const stored = JSON.stringify([older, buy, { id: 'broken' }]);
    const { storage, items } = memoryStorage({ [LISTS_STORAGE_KEY]: stored });
    await expect(repo(storage).list()).resolves.toEqual([buy]);
    expect(items.get(LISTS_STORAGE_KEY)).toBe(stored);
  });

  it('works for the session when storage is blocked', async () => {
    const repository = new LocalListsRepository(() => throwingStorage);
    await repository.upsert(buy);
    await expect(repository.list()).resolves.toEqual([buy]);
  });

  it('returns copies, so the caller cannot change stored data', async () => {
    const repository = repo();
    await repository.upsert(buy);
    const [first] = await repository.list();
    first?.items.push({ id: 'x', name: 'X', done: false });
    await expect(repository.list()).resolves.toEqual([buy]);
  });
});
