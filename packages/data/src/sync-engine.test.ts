import type { CountryMark, Trip } from '@postcards/core';
import type { RemoteRow, RemoteTables, SyncTable } from './account-upload';
import { LocalListsRepository } from './lists-repository';
import { LocalMarksRepository } from './local-marks-repository';
import { LocalPostcardsRepository } from './postcards-repository';
import { LocalRatingsRepository } from './ratings-repository';
import { SYNC_CURSOR_KEY, SyncEngine } from './sync-engine';
import { SyncOutbox, withOutbox } from './sync-outbox';
import { memoryStorage } from './test-storage';
import { LocalTripsRepository } from './trips-repository';

/** The account: rows per table; every write gets the next synced_at, as the server trigger does. */
function fakeAccount() {
  const tables = new Map<SyncTable, RemoteRow[]>();
  let clock = 0;
  const keyOf = (row: RemoteRow) => String(row.id ?? row.country_code);
  const remote: RemoteTables & { offline?: boolean; pulls: number } = {
    pulls: 0,
    pull: async (table) => [...(tables.get(table) ?? [])],
    pullSince: async (table, since) => {
      if (remote.offline) throw new Error('offline');
      remote.pulls += 1;
      return (tables.get(table) ?? [])
        .filter((r) => !since || String(r.synced_at) > since)
        .sort((a, b) => String(a.synced_at).localeCompare(String(b.synced_at)));
    },
    push: async (table, rows) => {
      if (remote.offline) throw new Error('offline');
      const current = tables.get(table) ?? [];
      for (const row of rows) {
        const written = {
          ...row,
          synced_at: `2026-12-10T00:00:${String(++clock).padStart(2, '0')}Z`,
        };
        const i = current.findIndex((r) => keyOf(r) === keyOf(row));
        if (i >= 0) current[i] = written;
        else current.push(written);
      }
      tables.set(table, current);
    },
  };
  return { remote, tables };
}

let minute = 0;
const now = () => new Date(Date.UTC(2026, 11, 10, 9, ++minute));

/** One device: its storage, outbox, the UI's wrapped repositories and the engine. */
function device(account: ReturnType<typeof fakeAccount>, userId = 'u1') {
  const { storage } = memoryStorage();
  const get = () => storage;
  const outbox = new SyncOutbox(get, now);
  const raw = {
    marks: new LocalMarksRepository(get),
    ratings: new LocalRatingsRepository(get),
    lists: new LocalListsRepository(get),
    memories: new LocalPostcardsRepository(get),
    trips: new LocalTripsRepository(get),
  };
  const ui = {
    marks: withOutbox(raw.marks, 'country_marks', (m: CountryMark) => m.countryCode, outbox),
    trips: withOutbox(raw.trips, 'trips', (t: Trip) => t.id, outbox),
  };
  const engine = new SyncEngine(userId, raw, account.remote, outbox, get);
  return { storage, outbox, raw, ui, engine };
}

const trip = (id: string, title: string, updatedAt = '2026-12-10T08:00:00.000Z'): Trip => ({
  id,
  title,
  stops: [],
  flights: [],
  expenses: [],
  createdAt: '2026-12-10T08:00:00.000Z',
  updatedAt,
});
const mark = (code: string, status: CountryMark['status']): CountryMark => ({
  countryCode: code,
  status,
  createdAt: '2026-12-10T08:00:00.000Z',
});

describe('SyncEngine (Phase 4 sync spec §4, ADR 0034)', () => {
  it('sends a change from one device and shows it on the other', async () => {
    const account = fakeAccount();
    const phone = device(account);
    const laptop = device(account);
    await phone.ui.marks.upsert(mark('JP', 'visited'));
    await phone.ui.trips.upsert(trip('t1', 'Tokyo'));
    expect(await phone.engine.sync()).toEqual({ sent: 2, received: 0 });
    expect(phone.outbox.size()).toBe(0);
    expect(await laptop.engine.sync()).toEqual({ sent: 0, received: 2 });
    expect(await laptop.raw.marks.list()).toEqual([expect.objectContaining({ countryCode: 'JP' })]);
    expect((await laptop.raw.trips.list()).map((t) => t.title)).toEqual(['Tokyo']);
    // Nothing comes back to the laptop as its own change.
    expect(laptop.outbox.size()).toBe(0);
  });

  it('syncs a status change, which keeps the mark’s creation time', async () => {
    const account = fakeAccount();
    const phone = device(account);
    const laptop = device(account);
    await phone.ui.marks.upsert(mark('IT', 'visited'));
    await phone.engine.sync();
    await laptop.engine.sync();
    await phone.ui.marks.upsert(mark('IT', 'lived'));
    await phone.engine.sync();
    await laptop.engine.sync();
    expect((await laptop.raw.marks.list())[0]?.status).toBe('lived');
  });

  it('sends a deletion as a tombstone, and the other device removes the record', async () => {
    const account = fakeAccount();
    const phone = device(account);
    const laptop = device(account);
    await phone.ui.trips.upsert(trip('t1', 'Tokyo'));
    await phone.engine.sync();
    await laptop.engine.sync();
    await phone.ui.trips.remove('t1');
    await phone.engine.sync();
    expect(account.tables.get('trips')?.[0]).toMatchObject({
      id: 't1',
      deleted_at: expect.any(String),
    });
    await laptop.engine.sync();
    expect(await laptop.raw.trips.list()).toEqual([]);
  });

  it('keeps the newest change when both devices edited the same record', async () => {
    const account = fakeAccount();
    const phone = device(account);
    const laptop = device(account);
    await phone.ui.trips.upsert(trip('t1', 'Tokyo'));
    await phone.engine.sync();
    await laptop.engine.sync();
    // Offline on both: the phone edits first, the laptop later.
    await phone.ui.trips.upsert(trip('t1', 'Tokyo (telefon)'));
    await laptop.ui.trips.upsert(trip('t1', 'Tokyo (dizüstü)'));
    await phone.engine.sync();
    await laptop.engine.sync(); // keeps its newer change and sends it
    await phone.engine.sync(); // takes the newer one
    expect((await phone.raw.trips.list())[0]?.title).toBe('Tokyo (dizüstü)');
    expect((await laptop.raw.trips.list())[0]?.title).toBe('Tokyo (dizüstü)');
  });

  it('drops an older local change that the account has already overtaken', async () => {
    const account = fakeAccount();
    const phone = device(account);
    const laptop = device(account);
    await laptop.ui.trips.upsert(trip('t1', 'Eski')); // earlier
    await phone.ui.trips.upsert(trip('t1', 'Yeni')); // later
    await phone.engine.sync();
    await laptop.engine.sync();
    expect((await laptop.raw.trips.list())[0]?.title).toBe('Yeni');
    expect(laptop.outbox.size()).toBe(0);
    expect(account.tables.get('trips')?.[0]).toMatchObject({ title: 'Yeni' });
    // Not silently (2026-12-10): the laptop keeps its own version and tells the user.
    expect(laptop.engine.conflicts()).toEqual([
      expect.objectContaining({
        table: 'trips',
        key: 't1',
        theirs: 'changed',
        mine: { op: 'upsert', record: expect.objectContaining({ title: 'Eski' }) },
      }),
    ]);
    expect(phone.engine.conflicts()).toEqual([]);
  });

  it('brings this device’s overtaken version back on "Bu cihazdakini kullan", for every device', async () => {
    const account = fakeAccount();
    const phone = device(account);
    const laptop = device(account);
    await laptop.ui.trips.upsert(trip('t1', 'Harcamalarım'));
    await phone.ui.trips.upsert(trip('t1', 'Hazırlık listem'));
    await phone.engine.sync();
    await laptop.engine.sync();
    const [lost] = laptop.engine.conflicts();
    if (!lost) throw new Error('no conflict');
    expect(await laptop.engine.keepMine(lost.id)).toBe(true);
    expect(laptop.engine.conflicts()).toEqual([]);
    expect((await laptop.raw.trips.list())[0]?.title).toBe('Harcamalarım');
    await laptop.engine.sync();
    await phone.engine.sync();
    expect((await phone.raw.trips.list())[0]?.title).toBe('Harcamalarım');
  });

  it('tells when this device removed a record that another device changed later, and can remove it again', async () => {
    const account = fakeAccount();
    const phone = device(account);
    const laptop = device(account);
    await phone.ui.trips.upsert(trip('t1', 'Roma'));
    await phone.engine.sync();
    await laptop.engine.sync();
    await laptop.ui.trips.remove('t1'); // earlier, offline
    await phone.ui.trips.upsert(trip('t1', 'Roma (yeni)')); // later
    await phone.engine.sync();
    await laptop.engine.sync();
    expect((await laptop.raw.trips.list())[0]?.title).toBe('Roma (yeni)');
    const [lost] = laptop.engine.conflicts();
    expect(lost).toMatchObject({ theirs: 'changed', mine: { op: 'remove' } });
    await laptop.engine.keepMine(lost?.id ?? '');
    expect(await laptop.raw.trips.list()).toEqual([]);
    await laptop.engine.sync();
    await phone.engine.sync();
    expect(await phone.raw.trips.list()).toEqual([]);
  });

  it('says nothing when the same change arrived from the other device', async () => {
    const account = fakeAccount();
    const phone = device(account);
    const laptop = device(account);
    await laptop.ui.marks.upsert(mark('FR', 'visited'));
    await phone.ui.marks.upsert(mark('FR', 'visited'));
    await phone.engine.sync();
    await laptop.engine.sync();
    expect(laptop.engine.conflicts()).toEqual([]);
  });

  it('brings a record back everywhere when it is restored after its deletion was synced (undo)', async () => {
    const account = fakeAccount();
    const phone = device(account);
    const laptop = device(account);
    await phone.ui.trips.upsert(trip('t1', 'Lizbon'));
    await phone.engine.sync();
    await laptop.engine.sync();
    await phone.ui.trips.remove('t1');
    await phone.engine.sync();
    await laptop.engine.sync();
    expect(await laptop.raw.trips.list()).toEqual([]);
    // "Geri al" after the deletion had already gone to the account.
    await phone.ui.trips.upsert(trip('t1', 'Lizbon'));
    await phone.engine.sync();
    await laptop.engine.sync();
    expect((await laptop.raw.trips.list())[0]?.title).toBe('Lizbon');
  });

  it('loses nothing when offline, and sends it on the next sync', async () => {
    const account = fakeAccount();
    const phone = device(account);
    await phone.ui.marks.upsert(mark('FR', 'visited'));
    account.remote.offline = true;
    await expect(phone.engine.sync()).rejects.toThrow('offline');
    expect(phone.outbox.size()).toBe(1);
    account.remote.offline = false;
    expect(await phone.engine.sync()).toMatchObject({ sent: 1 });
    expect(phone.outbox.size()).toBe(0);
  });

  it('asks only for rows written since the last pull', async () => {
    const account = fakeAccount();
    const phone = device(account);
    await phone.ui.trips.upsert(trip('t1', 'Tokyo'));
    await phone.engine.sync();
    const cursor = JSON.parse(phone.storage.getItem(SYNC_CURSOR_KEY) ?? '{}');
    expect(cursor.userId).toBe('u1');
    const second = await phone.engine.sync();
    expect(second).toEqual({ sent: 0, received: 0 });
    expect(phone.engine.lastSynced()).toEqual(expect.stringMatching(/^2026-/));
  });

  it('runs one sync at a time, and once more for a change made meanwhile', async () => {
    const account = fakeAccount();
    const phone = device(account);
    const pulls = account.remote.pulls;
    const first = phone.engine.sync();
    const second = phone.engine.sync();
    expect(second).toBe(first);
    await first;
    await new Promise((resolve) => setTimeout(resolve, 0));
    // Five tables per sync: the joined call did not start a parallel one, only one more after.
    expect(account.remote.pulls - pulls).toBe(10);
  });

  it('starts over for another account on the same device', async () => {
    const account = fakeAccount();
    const phone = device(account);
    phone.storage.setItem(
      SYNC_CURSOR_KEY,
      JSON.stringify({ userId: 'someone-else', tables: { trips: '9999' } }),
    );
    await device(account).ui.trips.upsert(trip('t1', 'x'));
    const other = device(account);
    await other.ui.trips.upsert(trip('t2', 'Roma'));
    await other.engine.sync();
    expect(await phone.engine.sync()).toMatchObject({ received: 1 });
  });
});
