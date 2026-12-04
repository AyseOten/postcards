import type { CountryMark } from '@postcards/core';
import {
  InvalidMarkError,
  LocalMarksRepository,
  MARKS_STORAGE_KEY,
  parseStoredMarks,
} from './local-marks-repository';
import { memoryStorage, throwingStorage } from './test-storage';

const now = () => new Date('2026-12-04T12:00:00Z');
const tr: CountryMark = {
  countryCode: 'TR',
  status: 'lived',
  createdAt: '2026-12-01T10:00:00.000Z',
  firstVisitYear: 1992,
  note: 'Evim',
};
const jp: CountryMark = {
  countryCode: 'JP',
  status: 'visited',
  createdAt: '2026-12-02T10:00:00.000Z',
};

function repo(storage = memoryStorage().storage) {
  return new LocalMarksRepository(() => storage, now);
}

describe('LocalMarksRepository (SPEC.md §5.7)', () => {
  it('starts empty', async () => {
    await expect(repo().list()).resolves.toEqual([]);
  });

  it('stores marks under postcards.marks.v1', async () => {
    const { storage, items } = memoryStorage();
    await repo(storage).upsert(tr);
    expect(MARKS_STORAGE_KEY).toBe('postcards.marks.v1');
    expect(JSON.parse(items.get(MARKS_STORAGE_KEY) ?? '[]')).toEqual([tr]);
  });

  it('keeps all marks, years and notes after a reload (SPEC.md §7)', async () => {
    const { storage } = memoryStorage();
    const first = repo(storage);
    await first.upsert(jp);
    await first.upsert(tr);

    const afterReload = repo(storage);
    await expect(afterReload.list()).resolves.toEqual([tr, jp]); // oldest first
  });

  it('replaces the mark for the same country', async () => {
    const repository = repo();
    await repository.upsert(tr);
    await repository.upsert({ ...tr, status: 'visited', note: 'Tatil' });
    await expect(repository.list()).resolves.toEqual([{ ...tr, status: 'visited', note: 'Tatil' }]);
  });

  it('removes a mark', async () => {
    const { storage, items } = memoryStorage();
    const repository = repo(storage);
    await repository.upsert(tr);
    await repository.upsert(jp);
    await repository.remove('TR');
    await expect(repository.list()).resolves.toEqual([jp]);
    expect(JSON.parse(items.get(MARKS_STORAGE_KEY) ?? '[]')).toEqual([jp]);
  });

  it('ignores removing a country that is not marked', async () => {
    const { storage, items } = memoryStorage();
    await repo(storage).remove('TR');
    expect(items.has(MARKS_STORAGE_KEY)).toBe(false);
  });

  it('rejects an invalid mark with the reasons', async () => {
    const repository = repo();
    const bad = { ...tr, countryCode: 'GL', note: 'x'.repeat(281) };
    await expect(repository.upsert(bad)).rejects.toThrow(InvalidMarkError);
    await expect(repository.upsert(bad)).rejects.toMatchObject({
      errors: ['unknown-country', 'note-too-long'],
    });
    await expect(repository.list()).resolves.toEqual([]);
  });

  it('stores the cleaned mark (trimmed note, no extra fields)', async () => {
    const { storage, items } = memoryStorage();
    await repo(storage).upsert({ ...jp, note: '  Kyoto  ', extra: true } as CountryMark);
    expect(JSON.parse(items.get(MARKS_STORAGE_KEY) ?? '[]')).toEqual([{ ...jp, note: 'Kyoto' }]);
  });

  it('returns copies, so callers cannot change stored marks', async () => {
    const repository = repo();
    await repository.upsert(tr);
    const [listed] = await repository.list();
    if (listed) listed.status = 'wishlist';
    await expect(repository.list()).resolves.toEqual([tr]);
  });
});

describe('blocked or missing storage (SPEC.md §5.7, §7)', () => {
  it('works for the session when storage throws', async () => {
    const repository = new LocalMarksRepository(() => throwingStorage, now);
    await repository.upsert(tr);
    await repository.upsert(jp);
    await repository.remove('JP');
    await expect(repository.list()).resolves.toEqual([tr]);
  });

  it('works for the session when there is no storage', async () => {
    const repository = new LocalMarksRepository(() => undefined, now);
    await repository.upsert(tr);
    await expect(repository.list()).resolves.toEqual([tr]);
  });

  it('keeps working when storage fills up after loading', async () => {
    const { storage } = memoryStorage();
    let full = false;
    const flaky = {
      getItem: storage.getItem,
      setItem: (key: string, value: string) => {
        if (full) throw new Error('QuotaExceededError');
        storage.setItem(key, value);
      },
    };
    const repository = new LocalMarksRepository(() => flaky, now);
    await repository.upsert(tr);
    full = true;
    await repository.upsert(jp);
    await expect(repository.list()).resolves.toEqual([tr, jp]);
  });
});

describe('parseStoredMarks (ADR 0008)', () => {
  it.each([null, undefined, '', 'not json', '{}', '"TR"', 'null'])(
    'reads %p as no marks',
    (raw) => {
      expect(parseStoredMarks(raw, now())).toEqual([]);
    },
  );

  it('keeps valid marks and skips broken ones', () => {
    const raw = JSON.stringify([tr, { countryCode: 'XX' }, 'junk', jp, { ...jp, status: 'been' }]);
    expect(parseStoredMarks(raw, now())).toEqual([tr, jp]);
  });

  it('keeps the newest mark when a country appears twice', () => {
    const older = { ...tr, status: 'wishlist', createdAt: '2026-01-01T00:00:00.000Z' };
    expect(parseStoredMarks(JSON.stringify([tr, older]), now())).toEqual([tr]);
  });

  it('does not rewrite storage just by reading broken data', async () => {
    const broken = JSON.stringify([tr, { countryCode: 'XX' }]);
    const { storage, items } = memoryStorage({ [MARKS_STORAGE_KEY]: broken });
    await expect(repo(storage).list()).resolves.toEqual([tr]);
    expect(items.get(MARKS_STORAGE_KEY)).toBe(broken);
  });
});
