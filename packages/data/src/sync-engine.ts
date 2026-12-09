import {
  CODECS,
  type Codec,
  type LocalStores,
  type RemoteRow,
  type RemoteTables,
  type SyncTable,
} from './account-upload';
import { browserLocalStorage, type KeyValueStorage } from './storage';
import type { OutboxEntry, SyncOutbox } from './sync-outbox';

/** localStorage key for the pull cursors, per user (Phase 4 sync spec §4, ADR 0034). */
export const SYNC_CURSOR_KEY = 'postcards.sync.cursor.v1';

const CHUNK = 200;

/** What a local repository offers the engine (the raw ones, which note nothing). */
interface Store<T> {
  list(): Promise<T[]>;
  upsert(record: T): Promise<void>;
  remove(key: string): Promise<void>;
}

interface Part<T> {
  table: SyncTable;
  codec: Codec<T>;
  store: Store<T>;
}

/** The account rows of marks and ratings are keyed by country; the rest by id. */
const rowKey = (table: SyncTable, row: RemoteRow) =>
  String(table === 'country_marks' || table === 'ratings' ? row.country_code : row.id);

/**
 * The same record apart from its change time (a pushed row carries the time of the change on
 * the device, so this device's own row comes back with a different updatedAt).
 */
function sameContent(a: unknown, b: unknown): boolean {
  if (a === undefined) return false;
  const strip = (r: unknown) => JSON.stringify({ ...(r as object), updatedAt: undefined });
  return strip(a) === strip(b);
}

export interface SyncResult {
  /** Records sent to the account (saves and deletions). */
  sent: number;
  /** Records from the account written on this device (saves and deletions). */
  received: number;
}

interface Cursors {
  userId: string;
  tables: Partial<Record<SyncTable, string>>;
  /** ISO time of the last sync that finished, for "Son eşitleme: 14:32". */
  lastAt?: string;
}

/**
 * Ongoing sync for a signed-in user (ADR 0034): pull the rows written since this device last
 * looked, keeping a local change that is newer; then push what is still waiting in the outbox,
 * deletions as tombstones. The newest change of a record wins. One sync at a time; a failure
 * loses nothing, the next sync picks up where this one stopped.
 */
export class SyncEngine {
  private running: Promise<SyncResult> | undefined;
  private again = false;

  constructor(
    private readonly userId: string,
    private readonly local: LocalStores,
    private readonly remote: RemoteTables,
    private readonly outbox: SyncOutbox,
    private readonly getStorage: () => KeyValueStorage | undefined = browserLocalStorage,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** When the last sync for this user finished, if any (ISO). */
  lastSynced(): string | undefined {
    return this.cursors().lastAt;
  }

  private parts(): Part<unknown>[] {
    const s = this.local;
    const parts: Part<never>[] = [
      { table: 'country_marks', codec: CODECS.marks, store: s.marks } as never,
      { table: 'ratings', codec: CODECS.ratings, store: s.ratings } as never,
      { table: 'travel_lists', codec: CODECS.lists, store: s.lists } as never,
      { table: 'memories', codec: CODECS.memories, store: s.memories } as never,
      { table: 'trips', codec: CODECS.trips, store: s.trips } as never,
    ];
    return parts as Part<unknown>[];
  }

  private cursors(): Cursors {
    try {
      const raw = this.getStorage()?.getItem(SYNC_CURSOR_KEY);
      const parsed = raw ? (JSON.parse(raw) as Cursors) : undefined;
      // Another account on this device starts from the beginning.
      if (parsed?.userId === this.userId && typeof parsed.tables === 'object') return parsed;
    } catch {
      // A broken store: pull everything once.
    }
    return { userId: this.userId, tables: {} };
  }

  private saveCursors(cursors: Cursors): void {
    try {
      this.getStorage()?.setItem(SYNC_CURSOR_KEY, JSON.stringify(cursors));
    } catch {
      // Without storage the next sync pulls everything again: slower, still correct.
    }
  }

  /** Runs a sync, or joins the one running (and runs once more after it). */
  sync(): Promise<SyncResult> {
    if (this.running) {
      this.again = true;
      return this.running;
    }
    this.running = this.run().finally(() => {
      this.running = undefined;
      if (this.again) {
        this.again = false;
        void this.sync().catch(() => undefined);
      }
    });
    return this.running;
  }

  private async run(): Promise<SyncResult> {
    const result: SyncResult = { sent: 0, received: 0 };
    const cursors = this.cursors();
    for (const part of this.parts()) {
      result.received += await this.pull(part, cursors);
      this.saveCursors(cursors);
    }
    for (const part of this.parts()) {
      result.sent += await this.push(part);
    }
    this.saveCursors({ ...cursors, lastAt: this.now().toISOString() });
    return result;
  }

  private async pull<T>({ table, codec, store }: Part<T>, cursors: Cursors): Promise<number> {
    const since = cursors.tables[table];
    const rows = this.remote.pullSince
      ? await this.remote.pullSince(table, since)
      : (await this.remote.pull(table)).filter((r) => !since || String(r.synced_at) > since);
    if (rows.length === 0) return 0;
    const pending = this.outbox.pending(table);
    const stale: Record<string, OutboxEntry> = {};
    const mine = new Map((await store.list()).map((r) => [codec.key(r), r]));
    let received = 0;
    let newest = since;
    for (const row of rows) {
      const synced = typeof row.synced_at === 'string' ? row.synced_at : undefined;
      if (synced && (!newest || synced > newest)) newest = synced;
      const key = rowKey(table, row);
      const changed = String(row.updated_at ?? '');
      const waiting = pending[key];
      // A change on this device that is newer than the account's: keep it, it is pushed next.
      if (waiting && waiting.at > changed) continue;
      if (waiting) stale[key] = waiting;
      if (row.deleted_at) {
        if (mine.has(key)) {
          await store.remove(key);
          mine.delete(key);
          received += 1;
        }
        continue;
      }
      const record = codec.fromRow(row);
      if (record === undefined) continue; // A row this version of the app cannot read.
      // This device's own change coming back: nothing new.
      if (sameContent(mine.get(key), record)) continue;
      await store.upsert(record);
      mine.set(key, record);
      received += 1;
    }
    // Local changes the account has since overtaken are dropped, not sent over newer ones.
    this.outbox.confirm(table, stale);
    if (newest) cursors.tables[table] = newest;
    return received;
  }

  private async push<T>({ table, codec, store }: Part<T>): Promise<number> {
    const pending = this.outbox.pending(table);
    const keys = Object.keys(pending);
    if (keys.length === 0) return 0;
    const mine = new Map((await store.list()).map((r) => [codec.key(r), r]));
    const rows: RemoteRow[] = [];
    const sent: Record<string, OutboxEntry> = {};
    for (const key of keys) {
      const entry = pending[key] as OutboxEntry;
      if (entry.op === 'remove') {
        if (entry.record === undefined) continue;
        rows.push({
          ...codec.toRow(entry.record as T, this.userId),
          updated_at: entry.at,
          deleted_at: entry.at,
        });
      } else {
        const record = mine.get(key);
        // Gone since (a removal replaces the entry), or never readable: nothing to send.
        if (record === undefined) {
          sent[key] = entry;
          continue;
        }
        rows.push({ ...codec.toRow(record, this.userId), updated_at: entry.at, deleted_at: null });
      }
      sent[key] = entry;
    }
    for (let i = 0; i < rows.length; i += CHUNK) {
      await this.remote.push(table, rows.slice(i, i + CHUNK));
    }
    this.outbox.confirm(table, sent);
    return rows.length;
  }
}
