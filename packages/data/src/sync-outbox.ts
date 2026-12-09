import type { SyncTable } from './account-upload';
import { browserLocalStorage, type KeyValueStorage } from './storage';

/** localStorage key for the changes not yet in the account (Phase 4 sync spec §4, ADR 0034). */
export const OUTBOX_STORAGE_KEY = 'postcards.sync.outbox.v1';

export interface OutboxEntry {
  op: 'upsert' | 'remove';
  /** ISO time of the change on this device; sent as the row's updated_at. */
  at: string;
  /** For a removal: the record as it was, so a tombstone row can be built from it. */
  record?: unknown;
}

type Entries = Partial<Record<SyncTable, Record<string, OutboxEntry>>>;

/**
 * The changes made on this device that the account has not confirmed yet: one entry per record
 * (the last change wins), kept across reloads. Cleared only after a successful push.
 */
export class SyncOutbox {
  private listeners = new Set<() => void>();

  constructor(
    private readonly getStorage: () => KeyValueStorage | undefined = browserLocalStorage,
    private readonly now: () => Date = () => new Date(),
  ) {}

  private read(): Entries {
    try {
      const raw = this.getStorage()?.getItem(OUTBOX_STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : {};
      return typeof parsed === 'object' && parsed !== null ? (parsed as Entries) : {};
    } catch {
      return {};
    }
  }

  private write(entries: Entries): void {
    try {
      this.getStorage()?.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Storage full or blocked: the next full sync still compares everything.
    }
  }

  /** Notes a change; a later change of the same record replaces it. */
  note(table: SyncTable, key: string, op: OutboxEntry['op'], record?: unknown): void {
    const entries = this.read();
    const entry: OutboxEntry = { op, at: this.now().toISOString() };
    if (op === 'remove' && record !== undefined) entry.record = record;
    entries[table] = { ...entries[table], [key]: entry };
    this.write(entries);
    for (const listener of this.listeners) listener();
  }

  /** A table's pending changes, by record key. */
  pending(table: SyncTable): Record<string, OutboxEntry> {
    return { ...this.read()[table] };
  }

  /** How many changes are waiting, over all tables. */
  size(): number {
    return Object.values(this.read()).reduce((n, t) => n + Object.keys(t ?? {}).length, 0);
  }

  /**
   * Drops the entries the account accepted. An entry changed again during the push (another
   * time) stays, so that newer change is sent next time.
   */
  confirm(table: SyncTable, sent: Readonly<Record<string, OutboxEntry>>): void {
    const entries = this.read();
    const accepted = (key: string, entry: OutboxEntry) => sent[key]?.at === entry.at;
    entries[table] = Object.fromEntries(
      Object.entries(entries[table] ?? {}).filter(([key, entry]) => !accepted(key, entry)),
    );
    this.write(entries);
  }

  clear(): void {
    this.write({});
  }

  /** Called after every noted change (the sync waits a few seconds, then sends). */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

/** The shape all five local repositories share. */
interface SyncedRepository {
  list(): Promise<unknown[]>;
  upsert(record: never): Promise<void>;
  remove(key: never): Promise<void>;
}

/** The record a repository saves, from its own upsert. */
type RecordOf<R> = R extends { upsert(record: infer T): Promise<void> } ? T : never;
/** The key a repository removes by. */
type KeyOf<R> = R extends { remove(key: infer K): Promise<void> } ? K : never;

/**
 * The same repository, noting each successful save and removal in the outbox. The UI keeps
 * using it as before (CLAUDE.md: the UI never touches storage or the account).
 */
export function withOutbox<R extends SyncedRepository>(
  repository: R,
  table: SyncTable,
  keyOf: (record: RecordOf<R>) => KeyOf<R> & string,
  outbox: SyncOutbox,
): R {
  const wrapped = Object.create(repository) as R;
  const upsert = repository.upsert.bind(repository) as (record: RecordOf<R>) => Promise<void>;
  const remove = repository.remove.bind(repository) as (key: KeyOf<R>) => Promise<void>;
  Object.assign(wrapped, {
    upsert: async (record: RecordOf<R>) => {
      await upsert(record);
      outbox.note(table, keyOf(record), 'upsert');
    },
    remove: async (key: KeyOf<R>) => {
      const all = (await repository.list()) as RecordOf<R>[];
      const before = all.find((r) => keyOf(r) === key);
      await remove(key);
      if (before !== undefined) outbox.note(table, key as string, 'remove', before);
    },
  });
  return wrapped;
}
