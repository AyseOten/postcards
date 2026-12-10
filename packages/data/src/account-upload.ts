import {
  checkList,
  checkMark,
  checkPostcard,
  checkRating,
  checkTrip,
  type CountryMark,
  type CountryRating,
  type Postcard,
  type TravelList,
  type Trip,
} from '@postcards/core';
import type { ListsRepository } from './lists-repository';
import type { MarksRepository } from './marks-repository';
import type { PostcardsRepository } from './postcards-repository';
import type { RatingsRepository } from './ratings-repository';
import { browserLocalStorage, type KeyValueStorage } from './storage';
import type { TripsRepository } from './trips-repository';

/**
 * The first sign-in on a device (Phase 4 spec §5.2, ADR 0026, ADR 0028): the guest data goes up
 * to the account once, and what the account already has from another device comes down. Merged
 * per record: the newer change wins and nothing is deleted.
 */

export type SyncTable = 'country_marks' | 'ratings' | 'travel_lists' | 'memories' | 'trips';
export type RemoteRow = Record<string, unknown>;

/** The signed-in user's rows on the server (RLS limits them to their own). */
export interface RemoteTables {
  /** Every row of the user's in a table, tombstones included. */
  pull(table: SyncTable): Promise<RemoteRow[]>;
  /** Inserts or replaces rows by their key. */
  push(table: SyncTable, rows: RemoteRow[]): Promise<void>;
  /**
   * The rows written after a moment (`synced_at`, set by the server; ADR 0034), oldest first.
   * Without it, the sync engine reads everything and filters.
   */
  pullSince?(table: SyncTable, since: string | undefined): Promise<RemoteRow[]>;
}

export interface Codec<T> {
  table: SyncTable;
  key(record: T): string;
  /** The record's last change, ISO 8601. */
  changed(record: T): string;
  toRow(record: T, userId: string): RemoteRow;
  /** A clean record, or undefined when the row is not valid for this version of the app. */
  fromRow(row: RemoteRow): T | undefined;
}

const iso = (value: unknown) =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value))
    ? new Date(value).toISOString()
    : undefined;
const opt = <K extends string>(key: K, value: unknown) =>
  value === null || value === undefined ? {} : ({ [key]: value } as Record<K, unknown>);

const marks: Codec<CountryMark> = {
  table: 'country_marks',
  key: (m) => m.countryCode,
  // Marks keep only when they were made; that is their last change on the device.
  changed: (m) => m.createdAt,
  toRow: (m, userId) => ({
    user_id: userId,
    country_code: m.countryCode,
    status: m.status,
    first_visit_year: m.firstVisitYear ?? null,
    created_at: m.createdAt,
    updated_at: m.createdAt,
    deleted_at: null,
  }),
  fromRow: (r) => {
    const check = checkMark({
      countryCode: r.country_code,
      status: r.status,
      createdAt: iso(r.updated_at) ?? iso(r.created_at),
      ...opt('firstVisitYear', r.first_visit_year),
    });
    return check.ok ? check.mark : undefined;
  },
};

const ratings: Codec<CountryRating> = {
  table: 'ratings',
  key: (r) => r.countryCode,
  changed: (r) => r.updatedAt,
  toRow: (r, userId) => ({
    user_id: userId,
    country_code: r.countryCode,
    scores: r.scores,
    updated_at: r.updatedAt,
    deleted_at: null,
  }),
  fromRow: (r) => {
    const check = checkRating({
      countryCode: r.country_code,
      scores: r.scores,
      updatedAt: iso(r.updated_at),
    });
    return check.ok && Object.keys(check.rating.scores).length > 0 ? check.rating : undefined;
  },
};

/** One buy, eat and see list per country: those meet by country and kind, routes by id. */
const listKey = (l: Pick<TravelList, 'id' | 'kind' | 'countryCode'>) =>
  l.kind === 'route' ? `route:${l.id}` : `${l.countryCode}:${l.kind}`;

const lists: Codec<TravelList> = {
  table: 'travel_lists',
  key: listKey,
  changed: (l) => l.updatedAt,
  toRow: (l, userId) => ({
    user_id: userId,
    id: l.id,
    country_code: l.countryCode,
    kind: l.kind,
    title: l.title ?? null,
    items: l.items,
    created_at: l.createdAt,
    updated_at: l.updatedAt,
    deleted_at: null,
  }),
  fromRow: (r) => {
    const check = checkList({
      id: r.id,
      countryCode: r.country_code,
      kind: r.kind,
      ...opt('title', r.title),
      items: r.items,
      createdAt: iso(r.created_at),
      updatedAt: iso(r.updated_at),
    });
    return check.ok ? check.list : undefined;
  },
};

const memories: Codec<Postcard> = {
  table: 'memories',
  key: (p) => p.id,
  changed: (p) => p.updatedAt,
  toRow: (p, userId) => ({
    user_id: userId,
    id: p.id,
    country_code: p.countryCode,
    date: p.date ?? null,
    text: p.text,
    companions: p.companions ?? [],
    places: p.places ?? null,
    trip_id: p.tripId ?? null,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
    deleted_at: null,
  }),
  fromRow: (r) => {
    const companions =
      Array.isArray(r.companions) && r.companions.length ? r.companions : undefined;
    const check = checkPostcard({
      id: r.id,
      countryCode: r.country_code,
      ...opt('date', r.date),
      text: r.text,
      ...opt('companions', companions),
      ...opt('places', r.places),
      ...opt('tripId', r.trip_id),
      createdAt: iso(r.created_at),
      updatedAt: iso(r.updated_at),
    });
    return check.ok ? check.postcard : undefined;
  },
};

const trips: Codec<Trip> = {
  table: 'trips',
  key: (t) => t.id,
  changed: (t) => t.updatedAt,
  toRow: (t, userId) => ({
    user_id: userId,
    id: t.id,
    title: t.title,
    start_date: t.start ?? null,
    end_date: t.end ?? null,
    stops: t.stops,
    flights: t.flights,
    expenses: t.expenses,
    // Phase 3.5: always sent, so clearing the list on one device clears it everywhere.
    checklist: t.checklist ?? [],
    reservations: t.reservations ?? [],
    created_at: t.createdAt,
    updated_at: t.updatedAt,
    deleted_at: null,
  }),
  fromRow: (r) => {
    const check = checkTrip({
      id: r.id,
      title: r.title,
      ...opt('start', r.start_date),
      ...opt('end', r.end_date),
      stops: r.stops,
      flights: r.flights,
      expenses: r.expenses,
      // Rows written before the Phase 3.5 migration have no such columns.
      ...(r.checklist !== undefined ? { checklist: r.checklist } : {}),
      ...(r.reservations !== undefined ? { reservations: r.reservations } : {}),
      createdAt: iso(r.created_at),
      updatedAt: iso(r.updated_at),
    });
    return check.ok ? check.trip : undefined;
  },
};

export interface MergePlan<T> {
  /** Rows to write to the account: records only on this device, or newer here. */
  push: RemoteRow[];
  /** Records to write on this device: only in the account, or newer there. */
  apply: T[];
  /** Records on this device replaced by a newer one with another id (a list of the same kind). */
  replace: T[];
}

/**
 * Merges one collection (pure). Per record the newer change wins; equal changes leave both as
 * they are. Tombstones in the account are ignored on the first sign-in: nothing is deleted.
 * A buy, eat or see list that exists on both sides with different ids keeps the newer one, and the
 * older one is tombstoned in the account or replaced on the device, so a country keeps one.
 */
export function planMerge<T>(
  codec: Codec<T>,
  local: readonly T[],
  rows: readonly RemoteRow[],
  userId: string,
): MergePlan<T> {
  const remote = new Map<string, { record: T; row: RemoteRow }>();
  for (const row of rows) {
    if (row.deleted_at) continue;
    const record = codec.fromRow(row);
    if (record) remote.set(codec.key(record), { record, row });
  }
  const plan: MergePlan<T> = { push: [], apply: [], replace: [] };
  const seen = new Set<string>();
  for (const record of local) {
    const key = codec.key(record);
    seen.add(key);
    const there = remote.get(key);
    if (!there) {
      plan.push.push(codec.toRow(record, userId));
      continue;
    }
    const here = Date.parse(codec.changed(record));
    const theirs = Date.parse(codec.changed(there.record));
    const sameRow = codec.toRow(there.record, userId).id === codec.toRow(record, userId).id;
    if (here > theirs) {
      plan.push.push(codec.toRow(record, userId));
      if (!sameRow) plan.push.push({ ...there.row, deleted_at: new Date().toISOString() });
    } else if (theirs > here) {
      if (sameRow) plan.apply.push(there.record);
      else {
        plan.replace.push(record);
        plan.apply.push(there.record);
      }
    }
  }
  for (const [key, { record }] of remote) if (!seen.has(key)) plan.apply.push(record);
  return plan;
}

export interface LocalStores {
  marks: MarksRepository;
  ratings: RatingsRepository;
  lists: ListsRepository;
  memories: PostcardsRepository;
  trips: TripsRepository;
  /** Trip documents, on the device only (Phase 3.5 spec §5.4): never uploaded, but cleared. */
  documents?: { clear(): Promise<void> };
}

export interface UploadSummary {
  /** Sent to the account. */
  uploaded: { countries: number; trips: number; memories: number; other: number };
  /** Brought to this device from the account. */
  received: number;
}

/** localStorage key: the accounts this device has already uploaded to. */
export const ACCOUNT_UPLOAD_KEY = 'postcards.account.v1';

export function hasUploaded(
  userId: string,
  storage: KeyValueStorage | undefined = browserLocalStorage(),
): boolean {
  try {
    const raw = JSON.parse(storage?.getItem(ACCOUNT_UPLOAD_KEY) ?? '{}') as {
      uploaded?: unknown;
    };
    return Array.isArray(raw.uploaded) && raw.uploaded.includes(userId);
  } catch {
    return false;
  }
}

function markUploaded(userId: string, storage: KeyValueStorage | undefined) {
  if (!storage) return;
  let uploaded: string[] = [];
  try {
    const raw = JSON.parse(storage.getItem(ACCOUNT_UPLOAD_KEY) ?? '{}') as { uploaded?: unknown };
    if (Array.isArray(raw.uploaded)) uploaded = raw.uploaded.filter((u) => typeof u === 'string');
  } catch {
    // A broken record is replaced.
  }
  storage.setItem(ACCOUNT_UPLOAD_KEY, JSON.stringify({ uploaded: [...uploaded, userId] }));
}

const CHUNK = 200;

/**
 * Uploads this device's data to the account and brings the account's data here, once per account
 * per device. Every collection is pulled before anything is written, and every write replaces by
 * key, so a failure part way (offline) is safe: the device is not marked as uploaded and the next
 * attempt runs the same merge again. Records that do not fit this device (a full collection) are
 * skipped, never lost: they stay in the account.
 */
export async function uploadGuestData(
  userId: string,
  local: LocalStores,
  remote: RemoteTables,
  storage: KeyValueStorage | undefined = browserLocalStorage(),
): Promise<UploadSummary> {
  const [m, r, l, p, t] = await Promise.all([
    remote.pull('country_marks'),
    remote.pull('ratings'),
    remote.pull('travel_lists'),
    remote.pull('memories'),
    remote.pull('trips'),
  ]);
  const plans = {
    marks: planMerge(marks, await local.marks.list(), m, userId),
    ratings: planMerge(ratings, await local.ratings.list(), r, userId),
    lists: planMerge(lists, await local.lists.list(), l, userId),
    memories: planMerge(memories, await local.memories.list(), p, userId),
    trips: planMerge(trips, await local.trips.list(), t, userId),
  };

  for (const [table, plan] of [
    ['country_marks', plans.marks],
    ['ratings', plans.ratings],
    ['travel_lists', plans.lists],
    ['memories', plans.memories],
    ['trips', plans.trips],
  ] as const) {
    for (let i = 0; i < plan.push.length; i += CHUNK) {
      await remote.push(table, plan.push.slice(i, i + CHUNK));
    }
  }

  let received = 0;
  const apply = async <T>(write: (record: T) => Promise<void>, records: readonly T[]) => {
    for (const record of records) {
      try {
        await write(record);
        received += 1;
      } catch {
        // A full collection on this device: the record stays in the account.
      }
    }
  };
  for (const list of plans.lists.replace) await local.lists.remove(list.id);
  await apply((x: CountryMark) => local.marks.upsert(x), plans.marks.apply);
  await apply((x: CountryRating) => local.ratings.upsert(x), plans.ratings.apply);
  await apply((x: TravelList) => local.lists.upsert(x), plans.lists.apply);
  await apply((x: Postcard) => local.memories.upsert(x), plans.memories.apply);
  await apply((x: Trip) => local.trips.upsert(x), plans.trips.apply);

  markUploaded(userId, storage);
  const live = (rows: RemoteRow[]) => rows.filter((row) => !row.deleted_at).length;
  return {
    uploaded: {
      countries: live(plans.marks.push),
      trips: live(plans.trips.push),
      memories: live(plans.memories.push),
      other: live(plans.ratings.push) + live(plans.lists.push),
    },
    received,
  };
}

/**
 * "Verilerimi indir" (Phase 4 spec §5.2): everything the account holds, as one JSON document.
 * Read through RLS, so it is exactly the user's own rows; deleted rows are left out.
 */
export async function exportAccount(
  remote: RemoteTables,
  now: Date = new Date(),
): Promise<{
  app: 'postcards';
  version: 1;
  exportedAt: string;
  tables: Record<SyncTable, RemoteRow[]>;
}> {
  const names: SyncTable[] = ['country_marks', 'ratings', 'travel_lists', 'memories', 'trips'];
  const pulled = await Promise.all(names.map((name) => remote.pull(name)));
  const tables = Object.fromEntries(
    names.map((name, i) => [name, (pulled[i] ?? []).filter((row) => !row.deleted_at)]),
  ) as Record<SyncTable, RemoteRow[]>;
  return { app: 'postcards', version: 1, exportedAt: now.toISOString(), tables };
}

/**
 * "Verilerimi indir" without an account (2026-12-09): everything on this device as one JSON file,
 * so a guest can keep a copy too. Settings are left out.
 */
export async function exportLocal(
  local: LocalStores,
  now: Date = new Date(),
): Promise<{
  app: 'postcards';
  version: 1;
  source: 'device';
  exportedAt: string;
  data: {
    marks: Awaited<ReturnType<MarksRepository['list']>>;
    ratings: Awaited<ReturnType<RatingsRepository['list']>>;
    lists: Awaited<ReturnType<ListsRepository['list']>>;
    memories: Awaited<ReturnType<PostcardsRepository['list']>>;
    trips: Awaited<ReturnType<TripsRepository['list']>>;
  };
}> {
  const [marks, ratings, lists, memories, trips] = await Promise.all([
    local.marks.list(),
    local.ratings.list(),
    local.lists.list(),
    local.memories.list(),
    local.trips.list(),
  ]);
  return {
    app: 'postcards',
    version: 1,
    source: 'device',
    exportedAt: now.toISOString(),
    data: { marks, ratings, lists, memories, trips },
  };
}

/**
 * Clears this device's marks, ratings, lists, memories and trips, when the user asks for it on
 * deleting the account or signing out (Phase 4 spec §5.2). Settings stay.
 */
export async function clearLocalData(local: LocalStores): Promise<void> {
  for (const m of await local.marks.list()) await local.marks.remove(m.countryCode);
  for (const r of await local.ratings.list()) await local.ratings.remove(r.countryCode);
  for (const l of await local.lists.list()) await local.lists.remove(l.id);
  for (const p of await local.memories.list()) await local.memories.remove(p.id);
  for (const t of await local.trips.list()) await local.trips.remove(t.id);
  await local.documents?.clear();
}

/** The codecs, for the sync step (§5.3) and tests. */
export const CODECS = { marks, ratings, lists, memories, trips } as const;
