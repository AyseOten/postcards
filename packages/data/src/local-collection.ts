import { browserLocalStorage, type KeyValueStorage } from './storage';

/**
 * A list of records in one localStorage key, shared by the local repositories that came after
 * marks (ratings, lists). Same rules as `LocalMarksRepository` (ADR 0008):
 * - every storage access is in try/catch; if storage is missing, blocked or full, records live
 *   in memory and the app keeps working for the session;
 * - records are read once per instance and every change is written through;
 * - invalid stored records are skipped when reading, never deleted by reading.
 */
export class LocalCollection<T> {
  private records: Map<string, T> | undefined;

  constructor(
    private readonly key: string,
    /** Returns a clean record, or undefined to skip it. */
    private readonly parse: (input: unknown) => T | undefined,
    /** The record's identity; later records with the same key win when `newer` says so. */
    private readonly keyOf: (record: T) => string,
    /** True when `a` should replace `b` for the same key while reading. */
    private readonly newer: (a: T, b: T) => boolean,
    private readonly getStorage: () => KeyValueStorage | undefined = browserLocalStorage,
  ) {}

  all(): T[] {
    return [...this.load().values()];
  }

  get(key: string): T | undefined {
    return this.load().get(key);
  }

  set(record: T): void {
    const records = this.load();
    records.set(this.keyOf(record), record);
    this.save(records);
  }

  /**
   * True when the record with this key is in storage itself, not only in memory for this
   * session (storage can be blocked or full). Reads storage again.
   */
  isStored(key: string): boolean {
    let raw: string | null | undefined;
    try {
      raw = this.getStorage()?.getItem(this.key);
    } catch {
      return false;
    }
    return parseArray(raw)
      .map(this.parse)
      .some((record) => record !== undefined && this.keyOf(record) === key);
  }

  delete(key: string): void {
    const records = this.load();
    if (records.delete(key)) this.save(records);
  }

  private load(): Map<string, T> {
    if (!this.records) {
      let raw: string | null | undefined;
      try {
        raw = this.getStorage()?.getItem(this.key);
      } catch {
        raw = undefined;
      }
      this.records = new Map();
      for (const record of parseArray(raw).map(this.parse)) {
        if (record === undefined) continue;
        const existing = this.records.get(this.keyOf(record));
        if (!existing || this.newer(record, existing)) this.records.set(this.keyOf(record), record);
      }
    }
    return this.records;
  }

  private save(records: Map<string, T>): void {
    try {
      this.getStorage()?.setItem(this.key, JSON.stringify([...records.values()]));
    } catch {
      // Storage blocked or full: the in-memory records still apply for this session.
    }
  }
}

function parseArray(raw: string | null | undefined): unknown[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

/** A record was rejected by validation; `errors` says why. */
export class InvalidRecordError extends Error {
  constructor(
    readonly kind: string,
    readonly errors: readonly string[],
  ) {
    super(`Invalid ${kind}: ${errors.join(', ')}`);
    this.name = 'InvalidRecordError';
  }
}
