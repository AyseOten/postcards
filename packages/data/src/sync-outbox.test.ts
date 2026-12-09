import type { CountryMark, Trip } from '@postcards/core';
import { LocalMarksRepository } from './local-marks-repository';
import { OUTBOX_STORAGE_KEY, SyncOutbox, withOutbox } from './sync-outbox';
import { memoryStorage } from './test-storage';
import { LocalTripsRepository } from './trips-repository';

const at = (minute: number) => new Date(Date.UTC(2026, 11, 9, 12, minute));
const trip = (id: string): Trip => ({
  id,
  title: 'Roma',
  stops: [],
  flights: [],
  expenses: [],
  createdAt: at(0).toISOString(),
  updatedAt: at(0).toISOString(),
});

function setup() {
  const { storage } = memoryStorage();
  let minute = 0;
  const outbox = new SyncOutbox(
    () => storage,
    () => at(++minute),
  );
  const trips = withOutbox(
    new LocalTripsRepository(() => storage),
    'trips',
    (t: Trip) => t.id,
    outbox,
  );
  const marks = withOutbox(
    new LocalMarksRepository(() => storage),
    'country_marks',
    (m: CountryMark) => m.countryCode,
    outbox,
  );
  return { storage, outbox, trips, marks };
}

describe('the sync outbox (Phase 4 sync spec §4, ADR 0034)', () => {
  it('notes saves and removals, the last change of a record winning', async () => {
    const { outbox, trips } = setup();
    await trips.upsert(trip('a'));
    await trips.upsert(trip('b'));
    await trips.upsert({ ...trip('a'), title: 'Roma ve Floransa' });
    await trips.remove('b');
    expect(outbox.pending('trips')).toEqual({
      a: { op: 'upsert', at: at(3).toISOString() },
      b: { op: 'remove', at: at(4).toISOString(), record: expect.objectContaining({ id: 'b' }) },
    });
    expect(outbox.size()).toBe(2);
    expect(await trips.list()).toHaveLength(1);
  });

  it('keeps the other methods of the repository and its reads unchanged', async () => {
    const { marks, outbox } = setup();
    await marks.upsert({ countryCode: 'JP', status: 'visited', createdAt: at(0).toISOString() });
    expect(await marks.list()).toEqual([expect.objectContaining({ countryCode: 'JP' })]);
    expect(outbox.pending('country_marks')).toEqual({
      JP: { op: 'upsert', at: expect.any(String) },
    });
  });

  it('does not note a removal of something that was not there', async () => {
    const { outbox, trips } = setup();
    await trips.remove('nothing');
    expect(outbox.size()).toBe(0);
  });

  it('survives a reload', async () => {
    const { storage, trips } = setup();
    await trips.upsert(trip('a'));
    expect(new SyncOutbox(() => storage).pending('trips')).toHaveProperty('a');
    expect(storage.getItem(OUTBOX_STORAGE_KEY)).toContain('"trips"');
  });

  it('drops only what the account accepted; a change made during the push stays', async () => {
    const { outbox, trips } = setup();
    await trips.upsert(trip('a'));
    await trips.upsert(trip('b'));
    const sent = outbox.pending('trips');
    await trips.upsert({ ...trip('b'), title: 'Yeni' });
    outbox.confirm('trips', sent);
    expect(Object.keys(outbox.pending('trips'))).toEqual(['b']);
  });

  it('tells listeners about each change', async () => {
    const { outbox, trips } = setup();
    const listener = jest.fn();
    const stop = outbox.subscribe(listener);
    await trips.upsert(trip('a'));
    stop();
    await trips.upsert(trip('b'));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('starts empty on a broken store, and can be cleared', async () => {
    const { storage } = memoryStorage();
    storage.setItem(OUTBOX_STORAGE_KEY, 'not json');
    const outbox = new SyncOutbox(() => storage);
    expect(outbox.size()).toBe(0);
    outbox.note('trips', 'x', 'upsert');
    outbox.clear();
    expect(outbox.size()).toBe(0);
  });
});
