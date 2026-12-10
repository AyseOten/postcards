import { Storage } from 'expo-sqlite/kv-store';
import { createLocalRepositories, syncStoreStorage } from '@postcards/data';

/**
 * The phone's repositories (Phase 6 spec §5, ADR 0035): the same wiring, keys and outbox as the
 * web, on Expo's SQLite key–value store. It reads and writes synchronously like localStorage,
 * so every repository and the sync engine run unchanged, and it works in Expo Go.
 */
export const storage = syncStoreStorage(Storage);

export const stores = createLocalRepositories(() => storage);
