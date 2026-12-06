import type { CountryRating } from '@postcards/core';
import { InvalidRecordError } from './local-collection';
import { LocalRatingsRepository, RATINGS_STORAGE_KEY } from './ratings-repository';
import { memoryStorage, throwingStorage } from './test-storage';

const jp: CountryRating = {
  countryCode: 'JP',
  scores: { shopping: 5, food: 4 },
  updatedAt: '2026-12-06T10:00:00.000Z',
};
const es: CountryRating = {
  countryCode: 'ES',
  scores: { nature: 4 },
  updatedAt: '2026-12-06T11:00:00.000Z',
};

describe('LocalRatingsRepository (Phase 2 spec §4, §5.2)', () => {
  it('stores ratings under postcards.ratings.v1 and keeps them after a reload', async () => {
    const { storage, items } = memoryStorage();
    await new LocalRatingsRepository(() => storage).upsert(jp);
    expect(RATINGS_STORAGE_KEY).toBe('postcards.ratings.v1');
    expect(JSON.parse(items.get(RATINGS_STORAGE_KEY) ?? '[]')).toEqual([jp]);
    await expect(new LocalRatingsRepository(() => storage).list()).resolves.toEqual([jp]);
  });

  it('keeps one rating per country, the latest one', async () => {
    const repository = new LocalRatingsRepository(() => memoryStorage().storage);
    await repository.upsert(jp);
    await repository.upsert(es);
    await repository.upsert({ ...jp, scores: { shopping: 3 } });
    await expect(repository.list()).resolves.toEqual([es, { ...jp, scores: { shopping: 3 } }]);
  });

  it('a rating with no scores left removes the country', async () => {
    const repository = new LocalRatingsRepository(() => memoryStorage().storage);
    await repository.upsert(jp);
    await repository.upsert({ ...jp, scores: {} });
    await expect(repository.list()).resolves.toEqual([]);
  });

  it('removes a rating', async () => {
    const repository = new LocalRatingsRepository(() => memoryStorage().storage);
    await repository.upsert(jp);
    await repository.remove('JP');
    await expect(repository.list()).resolves.toEqual([]);
  });

  it('rejects an invalid rating with the reasons', async () => {
    const repository = new LocalRatingsRepository(() => memoryStorage().storage);
    const bad = { ...jp, scores: { shopping: 9 } } as unknown as CountryRating;
    await expect(repository.upsert(bad)).rejects.toThrow(InvalidRecordError);
    await expect(repository.upsert(bad)).rejects.toMatchObject({ errors: ['invalid-score'] });
  });

  it('skips broken stored ratings without deleting them, newest wins for a country', async () => {
    const stored = JSON.stringify([
      { countryCode: 'XX', scores: {}, updatedAt: 'x' },
      { ...jp, scores: { shopping: 2 }, updatedAt: '2026-12-01T00:00:00.000Z' },
      jp,
      'not a rating',
    ]);
    const { storage, items } = memoryStorage({ [RATINGS_STORAGE_KEY]: stored });
    await expect(new LocalRatingsRepository(() => storage).list()).resolves.toEqual([jp]);
    expect(items.get(RATINGS_STORAGE_KEY)).toBe(stored);
  });

  it('works for the session when storage is blocked', async () => {
    const repository = new LocalRatingsRepository(() => throwingStorage);
    await repository.upsert(jp);
    await expect(repository.list()).resolves.toEqual([jp]);
  });

  it('starts empty on unreadable data', async () => {
    const { storage } = memoryStorage({ [RATINGS_STORAGE_KEY]: '{oops' });
    await expect(new LocalRatingsRepository(() => storage).list()).resolves.toEqual([]);
  });

  it('returns copies, so the caller cannot change stored data', async () => {
    const repository = new LocalRatingsRepository(() => memoryStorage().storage);
    await repository.upsert(jp);
    const [first] = await repository.list();
    if (first) first.scores.shopping = 1;
    await expect(repository.list()).resolves.toEqual([jp]);
  });
});
