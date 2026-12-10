/** The part of the Web Storage API the local repositories need. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Returns window.localStorage, or undefined when it does not exist (server, tests)
 * or when the browser blocks it (private mode, disabled cookies: accessing it throws).
 */
export function browserLocalStorage(): KeyValueStorage | undefined {
  try {
    return (globalThis as { localStorage?: KeyValueStorage }).localStorage;
  } catch {
    return undefined;
  }
}

/** A store with synchronous string reads and writes, like Expo's SQLite key–value store. */
export interface SyncKeyValueStore {
  getItemSync(key: string): string | null;
  setItemSync(key: string, value: string): void;
}

/**
 * The phone's storage behind the same interface as localStorage (Phase 6 spec §5), so every
 * local repository, the outbox and the sync engine run unchanged with the same keys.
 */
export function syncStoreStorage(store: SyncKeyValueStore): KeyValueStorage {
  return {
    getItem: (key) => store.getItemSync(key),
    setItem: (key, value) => store.setItemSync(key, value),
  };
}
