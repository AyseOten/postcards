import { noteMemoryId, POSTCARDS_PER_COUNTRY_MAX, type Postcard } from '@postcards/core';
import { InvalidRecordError } from './local-collection';
import { LocalMarksRepository, MARKS_STORAGE_KEY } from './local-marks-repository';
import { migrateNotesToPostcards, withNotesMigrated } from './migrate-notes';
import {
  LocalPostcardsRepository,
  POSTCARDS_STORAGE_KEY,
  PostcardLimitError,
} from './postcards-repository';
import type { KeyValueStorage } from './storage';
import { memoryStorage, throwingStorage } from './test-storage';

const kyoto: Postcard = {
  id: 'p1',
  countryCode: 'JP',
  date: '2024-04',
  text: 'Kyoto çok güzeldi',
  companions: ['Elif', 'Can'],
  places: 'Kyoto, Nara',
  createdAt: '2026-12-07T10:00:00.000Z',
  updatedAt: '2026-12-07T10:00:00.000Z',
};
const tokyo: Postcard = {
  id: 'p2',
  countryCode: 'JP',
  date: '2019',
  text: 'İlk gidişimiz',
  createdAt: '2026-12-07T11:00:00.000Z',
  updatedAt: '2026-12-07T11:00:00.000Z',
};

describe('LocalPostcardsRepository (Phase 2 spec §4, §5.8)', () => {
  it('stores memories under postcards.postcards.v1, newest date first, after a reload', async () => {
    const { storage, items } = memoryStorage();
    const repository = new LocalPostcardsRepository(() => storage);
    await repository.upsert(tokyo);
    await repository.upsert(kyoto);
    expect(POSTCARDS_STORAGE_KEY).toBe('postcards.postcards.v1');
    expect(JSON.parse(items.get(POSTCARDS_STORAGE_KEY) ?? '[]')).toHaveLength(2);
    await expect(new LocalPostcardsRepository(() => storage).list()).resolves.toEqual([
      kyoto,
      tokyo,
    ]);
  });

  it('replaces a memory with the same id and removes one', async () => {
    const repository = new LocalPostcardsRepository(() => memoryStorage().storage);
    await repository.upsert(kyoto);
    await repository.upsert({ ...kyoto, text: 'Düzenlendi' });
    await expect(repository.list()).resolves.toEqual([{ ...kyoto, text: 'Düzenlendi' }]);
    await repository.remove('p1');
    await expect(repository.list()).resolves.toEqual([]);
  });

  it('rejects an invalid memory', async () => {
    const repository = new LocalPostcardsRepository(() => memoryStorage().storage);
    await expect(repository.upsert({ ...kyoto, text: ' ' })).rejects.toBeInstanceOf(
      InvalidRecordError,
    );
  });

  it('allows 50 memories per country, and edits after that', async () => {
    const repository = new LocalPostcardsRepository(() => memoryStorage().storage);
    for (let i = 0; i < POSTCARDS_PER_COUNTRY_MAX; i++) {
      await repository.upsert({ ...tokyo, id: `p${i}` });
    }
    await expect(repository.upsert({ ...tokyo, id: 'one-more' })).rejects.toBeInstanceOf(
      PostcardLimitError,
    );
    await expect(repository.upsert({ ...tokyo, id: 'p0', text: 'Düzenlendi' })).resolves.toBe(
      undefined,
    );
    await expect(repository.upsert({ ...tokyo, id: 'it', countryCode: 'IT' })).resolves.toBe(
      undefined,
    );
  });

  it('skips broken stored records without deleting them', async () => {
    const raw = JSON.stringify([kyoto, { id: 'x', text: 1 }]);
    const { storage, items } = memoryStorage({ [POSTCARDS_STORAGE_KEY]: raw });
    await expect(new LocalPostcardsRepository(() => storage).list()).resolves.toEqual([kyoto]);
    expect(items.get(POSTCARDS_STORAGE_KEY)).toBe(raw);
  });

  it('keeps working for the session when storage is blocked, and says it is not stored', async () => {
    const repository = new LocalPostcardsRepository(() => throwingStorage);
    await repository.upsert(kyoto);
    await expect(repository.list()).resolves.toEqual([kyoto]);
    await expect(repository.isStored('p1')).resolves.toBe(false);
  });
});

describe('migrateNotesToPostcards (ADR 0023)', () => {
  const now = () => new Date('2026-12-07T12:00:00Z');
  const marksWith = (storage: KeyValueStorage) => new LocalMarksRepository(() => storage, now);
  const jpMark = {
    countryCode: 'JP',
    status: 'visited',
    firstVisitYear: 2019,
    note: 'Tokyo, Elif ile',
    createdAt: '2025-05-01T00:00:00.000Z',
  };
  const itMark = { countryCode: 'IT', status: 'lived', createdAt: '2025-06-01T00:00:00.000Z' };

  it('turns each note into a memory and removes it from the mark', async () => {
    const { storage } = memoryStorage({ [MARKS_STORAGE_KEY]: JSON.stringify([jpMark, itMark]) });
    const marks = marksWith(storage);
    const postcards = new LocalPostcardsRepository(() => storage);

    await expect(migrateNotesToPostcards(marks, postcards)).resolves.toBe(1);

    await expect(postcards.list()).resolves.toEqual([
      {
        id: noteMemoryId('JP'),
        countryCode: 'JP',
        date: '2019',
        text: 'Tokyo, Elif ile',
        createdAt: jpMark.createdAt,
        updatedAt: jpMark.createdAt,
      },
    ]);
    const after = await marksWith(storage).list();
    expect(after.find((m) => m.countryCode === 'JP')).toEqual({
      countryCode: 'JP',
      status: 'visited',
      firstVisitYear: 2019,
      createdAt: jpMark.createdAt,
    });
    expect(after.find((m) => m.countryCode === 'IT')).toEqual(itMark);
  });

  it('does nothing twice, and never overwrites a memory the user has edited', async () => {
    const { storage } = memoryStorage({ [MARKS_STORAGE_KEY]: JSON.stringify([jpMark]) });
    const postcards = new LocalPostcardsRepository(() => storage);
    // A crash after the memory was written but before the note was removed:
    const edited: Postcard = {
      id: noteMemoryId('JP'),
      countryCode: 'JP',
      text: 'Düzenledim',
      createdAt: jpMark.createdAt,
      updatedAt: '2026-12-07T00:00:00.000Z',
    };
    await postcards.upsert(edited);

    await expect(migrateNotesToPostcards(marksWith(storage), postcards)).resolves.toBe(1);
    await expect(migrateNotesToPostcards(marksWith(storage), postcards)).resolves.toBe(0);
    await expect(postcards.list()).resolves.toEqual([edited]);
  });

  it('keeps the note when the memory cannot be stored', async () => {
    const marksStorage = memoryStorage({ [MARKS_STORAGE_KEY]: JSON.stringify([jpMark]) });
    const marks = marksWith(marksStorage.storage);
    const postcards = new LocalPostcardsRepository(() => throwingStorage);

    await expect(migrateNotesToPostcards(marks, postcards)).resolves.toBe(0);
    const stored = JSON.parse(marksStorage.items.get(MARKS_STORAGE_KEY) ?? '[]');
    expect(stored[0].note).toBe('Tokyo, Elif ile');
  });

  it('is cheap when there are no notes', async () => {
    const { storage } = memoryStorage({ [MARKS_STORAGE_KEY]: JSON.stringify([itMark]) });
    const postcards = new LocalPostcardsRepository(() => storage);
    await expect(migrateNotesToPostcards(marksWith(storage), postcards)).resolves.toBe(0);
    await expect(postcards.list()).resolves.toEqual([]);
  });
});

describe('withNotesMigrated (ADR 0023)', () => {
  const now = () => new Date('2026-12-07T12:00:00Z');
  const jpMark = {
    countryCode: 'JP',
    status: 'visited',
    note: 'Kyoto',
    createdAt: '2025-05-01T00:00:00.000Z',
  };

  it('moves the notes once, before the first read of either repository', async () => {
    const { storage } = memoryStorage({ [MARKS_STORAGE_KEY]: JSON.stringify([jpMark]) });
    const inner = new LocalPostcardsRepository(() => storage);
    const upsert = jest.spyOn(inner, 'upsert');
    const { marks, postcards } = withNotesMigrated(
      new LocalMarksRepository(() => storage, now),
      inner,
    );

    const [memories, marked] = await Promise.all([postcards.list(), marks.list()]);
    expect(memories.map((p) => p.text)).toEqual(['Kyoto']);
    expect(marked[0]).not.toHaveProperty('note');
    await marks.list();
    expect(upsert).toHaveBeenCalledTimes(1);
  });

  it('keeps the note on the mark when the memory is only kept for this session', async () => {
    const { storage } = memoryStorage({ [MARKS_STORAGE_KEY]: JSON.stringify([jpMark]) });
    const { marks, postcards } = withNotesMigrated(
      new LocalMarksRepository(() => storage, now),
      new LocalPostcardsRepository(() => throwingStorage),
    );
    expect((await postcards.list()).map((p) => p.text)).toEqual(['Kyoto']);
    await expect(marks.list()).resolves.toEqual([jpMark]);
  });
});
