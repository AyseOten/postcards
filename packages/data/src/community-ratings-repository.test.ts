import {
  COMMUNITY_FRESH_MS,
  HttpCommunityRatingsRepository,
  type JsonFetcher,
} from './community-ratings-repository';

const answer = (body: unknown, ok = true) =>
  Promise.resolve({ ok, json: () => Promise.resolve(body) });

describe('HttpCommunityRatingsRepository (Phase 2 spec §6)', () => {
  it('asks the route for the country and returns the checked scores', async () => {
    const fetcher = jest.fn<ReturnType<JsonFetcher>, Parameters<JsonFetcher>>(() =>
      answer([
        { category: 'food', average: 4.8, raters: 1240 },
        { category: 'culture', average: 4, raters: 3 },
      ]),
    );
    const repo = new HttpCommunityRatingsRepository(undefined, fetcher);
    expect(await repo.forCountry('JP')).toEqual([{ category: 'food', average: 4.8, raters: 1240 }]);
    expect(fetcher).toHaveBeenCalledWith('/api/community-ratings?country=JP');
  });

  it('keeps an answer for an hour, then asks again', async () => {
    let now = 0;
    const fetcher = jest.fn(() => answer([{ category: 'food', average: 4, raters: 20 }]));
    const repo = new HttpCommunityRatingsRepository(undefined, fetcher, () => now);
    await repo.forCountry('JP');
    now = COMMUNITY_FRESH_MS - 1;
    await repo.forCountry('JP');
    expect(fetcher).toHaveBeenCalledTimes(1);
    now = COMMUNITY_FRESH_MS;
    await repo.forCountry('JP');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('gives undefined offline, or the last answer it had', async () => {
    let now = 0;
    let online = true;
    const fetcher: JsonFetcher = () =>
      online
        ? answer([{ category: 'food', average: 4, raters: 20 }])
        : Promise.reject(new Error('offline'));
    const repo = new HttpCommunityRatingsRepository(
      (c) => `https://x/${c}`,
      fetcher,
      () => now,
    );
    online = false;
    expect(await repo.forCountry('JP')).toBeUndefined();
    online = true;
    await repo.forCountry('JP');
    online = false;
    now = COMMUNITY_FRESH_MS * 2;
    expect(await repo.forCountry('JP')).toEqual([{ category: 'food', average: 4, raters: 20 }]);
  });

  it('treats a server error like no network', async () => {
    const repo = new HttpCommunityRatingsRepository(undefined, () => answer({ error: 'x' }, false));
    expect(await repo.forCountry('JP')).toBeUndefined();
  });
});
