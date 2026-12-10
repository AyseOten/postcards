import type { Postcard, TravelList, Trip } from '@postcards/core';
import {
  exportLocal,
  ACCOUNT_UPLOAD_KEY,
  clearLocalData,
  CODECS,
  exportAccount,
  hasUploaded,
  planMerge,
  uploadGuestData,
  type LocalStores,
  type RemoteRow,
  type RemoteTables,
  type SyncTable,
} from './account-upload';
import { LocalListsRepository } from './lists-repository';
import { LocalMarksRepository } from './local-marks-repository';
import { LocalPostcardsRepository } from './postcards-repository';
import { LocalRatingsRepository } from './ratings-repository';
import { memoryStorage } from './test-storage';
import { LocalTripsRepository } from './trips-repository';

const USER = 'u1';
const OLD = '2026-01-01T00:00:00.000Z';
const NEW = '2026-06-01T00:00:00.000Z';

function localStores(storage = memoryStorage().storage): LocalStores {
  const get = () => storage;
  return {
    marks: new LocalMarksRepository(get),
    ratings: new LocalRatingsRepository(get),
    lists: new LocalListsRepository(get),
    memories: new LocalPostcardsRepository(get),
    trips: new LocalTripsRepository(get),
  };
}

/** The account's rows in memory; `push` replaces by key like Postgres' upsert. */
function fakeRemote(initial: Partial<Record<SyncTable, RemoteRow[]>> = {}) {
  const tables = new Map<SyncTable, RemoteRow[]>(
    Object.entries(initial) as [SyncTable, RemoteRow[]][],
  );
  const keyOf = (row: RemoteRow) => String(row.id ?? row.country_code);
  const remote: RemoteTables & { failOn?: SyncTable } = {
    pull: async (table) => {
      if (remote.failOn === table) throw new Error('offline');
      return [...(tables.get(table) ?? [])];
    },
    push: async (table, rows) => {
      const current = tables.get(table) ?? [];
      for (const row of rows) {
        const i = current.findIndex((r) => keyOf(r) === keyOf(row));
        if (i >= 0) current[i] = row;
        else current.push(row);
      }
      tables.set(table, current);
    },
  };
  return { remote, tables };
}

const memory = (id: string, updatedAt: string, text = id): Postcard => ({
  id,
  countryCode: 'JP',
  text,
  createdAt: OLD,
  updatedAt,
});

const trip = (id: string, updatedAt: string, title = id): Trip => ({
  id,
  title,
  start: '2027-04-01',
  stops: [{ id: 's', countryCode: 'JP' }],
  flights: [],
  expenses: [],
  createdAt: OLD,
  updatedAt,
});

describe('the first sign-in on a device (Phase 4 spec §5.2)', () => {
  it('uploads a guest’s data to an empty account and says how much', async () => {
    const { storage } = memoryStorage();
    const local = localStores(storage);
    await local.marks.upsert({ countryCode: 'JP', status: 'visited', createdAt: OLD });
    await local.marks.upsert({
      countryCode: 'IT',
      status: 'lived',
      firstVisitYear: 2019,
      createdAt: OLD,
    });
    await local.trips.upsert(trip('t1', OLD));
    await local.memories.upsert(memory('m1', OLD));
    await local.ratings.upsert({ countryCode: 'JP', scores: { food: 5 }, updatedAt: OLD });
    const { remote, tables } = fakeRemote();

    const summary = await uploadGuestData(USER, local, remote, storage);

    expect(summary).toEqual({
      uploaded: { countries: 2, trips: 1, memories: 1, other: 1 },
      received: 0,
    });
    expect(tables.get('country_marks')).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          user_id: USER,
          country_code: 'IT',
          status: 'lived',
          first_visit_year: 2019,
        }),
      ]),
    );
    expect(tables.get('trips')?.[0]).toMatchObject({
      id: 't1',
      start_date: '2027-04-01',
      deleted_at: null,
    });
    expect(hasUploaded(USER, storage)).toBe(true);
    expect(hasUploaded('someone-else', storage)).toBe(false);
  });

  it('brings the account’s records to a new device, valid ones only', async () => {
    const { storage } = memoryStorage();
    const local = localStores(storage);
    const { remote } = fakeRemote({
      trips: [CODECS.trips.toRow(trip('t9', NEW, 'Kore'), USER)],
      country_marks: [
        CODECS.marks.toRow({ countryCode: 'KR', status: 'visited', createdAt: NEW }, USER),
        // From a later app version or a bad write: skipped, not crashed on.
        { user_id: USER, country_code: 'ZZ', status: 'visited', updated_at: NEW },
      ],
    });
    const summary = await uploadGuestData(USER, local, remote, storage);
    expect(summary.received).toBe(2);
    expect((await local.trips.list()).map((t) => t.title)).toEqual(['Kore']);
    expect((await local.marks.list()).map((m) => m.countryCode)).toEqual(['KR']);
  });

  it('keeps the newer side of a record changed on both, and deletes nothing', async () => {
    const local = localStores();
    await local.memories.upsert(memory('here-newer', NEW, 'bu cihaz'));
    await local.memories.upsert(memory('there-newer', OLD, 'eski'));
    const { remote, tables } = fakeRemote({
      memories: [
        CODECS.memories.toRow(memory('here-newer', OLD, 'eski'), USER),
        CODECS.memories.toRow(memory('there-newer', NEW, 'öteki cihaz'), USER),
        // Removed on another device: the first sign-in does not delete it here.
        { ...CODECS.memories.toRow(memory('gone', NEW), USER), deleted_at: NEW },
      ],
    });
    await uploadGuestData(USER, local, remote);
    const texts = Object.fromEntries((await local.memories.list()).map((p) => [p.id, p.text]));
    expect(texts).toEqual({ 'here-newer': 'bu cihaz', 'there-newer': 'öteki cihaz' });
    const up = tables.get('memories')?.find((r) => r.id === 'here-newer');
    expect(up?.text).toBe('bu cihaz');
  });

  it('keeps one buy list per country when both sides have one, with the newer winning', () => {
    const list = (id: string, updatedAt: string, name: string): TravelList => ({
      id,
      countryCode: 'JP',
      kind: 'buy',
      items: [{ id: 'i', name, done: false }],
      createdAt: OLD,
      updatedAt,
    });
    const theirs = CODECS.lists.toRow(list('remote-id', OLD, 'Matcha'), USER);
    const plan = planMerge(CODECS.lists, [list('local-id', NEW, 'Shiseido')], [theirs], USER);
    expect(plan.push.map((r) => [r.id, r.deleted_at === null])).toEqual([
      ['local-id', true],
      ['remote-id', false],
    ]);

    const older = planMerge(
      CODECS.lists,
      [list('local-id', OLD, 'Shiseido')],
      [CODECS.lists.toRow(list('remote-id', NEW, 'Matcha'), USER)],
      USER,
    );
    expect(older.replace.map((l) => l.id)).toEqual(['local-id']);
    expect(older.apply.map((l) => l.id)).toEqual(['remote-id']);
  });

  it('changes nothing and stays unmarked when the account cannot be reached', async () => {
    const { storage } = memoryStorage();
    const local = localStores(storage);
    await local.marks.upsert({ countryCode: 'JP', status: 'visited', createdAt: OLD });
    const { remote, tables } = fakeRemote();
    remote.failOn = 'trips';
    await expect(uploadGuestData(USER, local, remote, storage)).rejects.toThrow('offline');
    expect(tables.size).toBe(0);
    expect(hasUploaded(USER, storage)).toBe(false);
    expect(storage.getItem(ACCOUNT_UPLOAD_KEY)).toBeNull();
  });

  it('carries a trip’s checklist and reservations, and reads rows from before they existed (Phase 3.5)', () => {
    const t = {
      ...trip('t5', NEW),
      checklist: [{ id: 'c', text: 'Pasaport', done: false, category: 'documents' as const }],
      reservations: [{ id: 'r', kind: 'hotel' as const, name: 'Granbell' }],
    };
    const row = CODECS.trips.toRow(t, USER);
    expect(row).toMatchObject({ checklist: t.checklist, reservations: t.reservations });
    expect(CODECS.trips.fromRow(row)).toEqual(t);
    const old: Record<string, unknown> = { ...row };
    delete old.checklist;
    delete old.reservations;
    expect(CODECS.trips.fromRow(old as typeof row)).toEqual(trip('t5', NEW));
  });

  it('round-trips every kind of record through its row', () => {
    const t = trip('t1', NEW);
    expect(CODECS.trips.fromRow(CODECS.trips.toRow(t, USER))).toEqual(t);
    const p: Postcard = {
      ...memory('m', NEW),
      date: '2024-04',
      companions: ['Elif'],
      places: 'Kyoto',
    };
    expect(CODECS.memories.fromRow(CODECS.memories.toRow(p, USER))).toEqual(p);
  });

  it('exports everything the account holds as one document, without deleted rows', async () => {
    const { remote } = fakeRemote({
      trips: [CODECS.trips.toRow(trip('t1', NEW), USER)],
      memories: [{ ...CODECS.memories.toRow(memory('gone', NEW), USER), deleted_at: NEW }],
    });
    const file = await exportAccount(remote, new Date(NEW));
    expect(file).toMatchObject({ app: 'postcards', version: 1, exportedAt: NEW });
    expect(file.tables.trips.map((r) => r.id)).toEqual(['t1']);
    expect(file.tables.memories).toEqual([]);
    expect(Object.keys(file.tables).sort()).toEqual([
      'country_marks',
      'memories',
      'ratings',
      'travel_lists',
      'trips',
    ]);
  });

  it('clears this device’s data when asked, trip documents too', async () => {
    const local = localStores();
    await local.marks.upsert({ countryCode: 'JP', status: 'visited', createdAt: OLD });
    await local.trips.upsert(trip('t1', OLD));
    await local.memories.upsert(memory('m1', OLD));
    const documents = { clear: jest.fn(async () => {}) };
    await clearLocalData({ ...local, documents });
    expect(documents.clear).toHaveBeenCalledTimes(1);
    expect(await local.marks.list()).toEqual([]);
    expect(await local.trips.list()).toEqual([]);
    expect(await local.memories.list()).toEqual([]);
  });
});

describe('exportLocal (2026-12-09)', () => {
  it('puts everything on this device in one file, without an account', async () => {
    const local = localStores();
    await local.marks.upsert({
      countryCode: 'JP',
      status: 'visited',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    const file = await exportLocal(local, new Date('2026-12-09T10:00:00.000Z'));
    expect(file).toEqual(
      expect.objectContaining({
        app: 'postcards',
        version: 1,
        source: 'device',
        exportedAt: '2026-12-09T10:00:00.000Z',
      }),
    );
    expect(file.data.marks.map((m) => m.countryCode)).toEqual(['JP']);
    expect(file.data).toEqual(
      expect.objectContaining({ ratings: [], lists: [], memories: [], trips: [] }),
    );
  });
});

describe('memories keep their trip in the account (2026-12-10)', () => {
  it('sends the trip id as trip_id and reads it back', () => {
    const written: Postcard = { ...memory('m1', NEW), tripId: 'trip-1' };
    const row = CODECS.memories.toRow(written, USER);
    expect(row.trip_id).toBe('trip-1');
    expect(CODECS.memories.fromRow(row)).toEqual(written);
    const older = CODECS.memories.toRow(memory('m2', NEW), USER);
    expect(older.trip_id).toBeNull();
    expect(CODECS.memories.fromRow(older)).not.toHaveProperty('tripId');
  });
});
