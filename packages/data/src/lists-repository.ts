import { checkList, type TravelList } from '@postcards/core';
import { InvalidRecordError, LocalCollection } from './local-collection';
import { browserLocalStorage, type KeyValueStorage } from './storage';

/** localStorage key for lists and routes (Phase 2 spec §4). */
export const LISTS_STORAGE_KEY = 'postcards.lists.v1';

export class DuplicateListError extends Error {
  constructor(
    readonly countryCode: string,
    readonly kind: string,
  ) {
    super(`${countryCode} already has a ${kind} list`);
    this.name = 'DuplicateListError';
  }
}

/** The user's lists and routes. The UI only talks to this interface. */
export interface ListsRepository {
  list(): Promise<TravelList[]>;
  /**
   * Inserts the list or replaces the list with the same id. A country has one buy, eat and see
   * list; a second one is rejected with `DuplicateListError`. Routes can be many.
   */
  upsert(list: TravelList): Promise<void>;
  remove(id: string): Promise<void>;
}

const copy = (list: TravelList): TravelList => ({
  ...list,
  items: list.items.map((item) => ({ ...item })),
});

export class LocalListsRepository implements ListsRepository {
  private readonly collection: LocalCollection<TravelList>;

  constructor(getStorage: () => KeyValueStorage | undefined = browserLocalStorage) {
    this.collection = new LocalCollection(
      LISTS_STORAGE_KEY,
      (input) => {
        const result = checkList(input);
        return result.ok ? result.list : undefined;
      },
      (list) => list.id,
      (a, b) => a.updatedAt > b.updatedAt,
      getStorage,
    );
  }

  async list(): Promise<TravelList[]> {
    const lists = this.collection.all();
    // Stored data written by hand or by an old bug could hold two buy lists for one country:
    // the newest wins, the other is hidden (not deleted), like marks (ADR 0008).
    const single = new Map<string, TravelList>();
    const routes: TravelList[] = [];
    for (const list of lists) {
      if (list.kind === 'route') {
        routes.push(list);
        continue;
      }
      const key = `${list.countryCode}:${list.kind}`;
      const existing = single.get(key);
      if (!existing || list.updatedAt > existing.updatedAt) single.set(key, list);
    }
    return [...single.values(), ...routes]
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
      .map(copy);
  }

  async upsert(list: TravelList): Promise<void> {
    const result = checkList(list);
    if (!result.ok) throw new InvalidRecordError('list', result.errors);
    const clean = result.list;
    if (clean.kind !== 'route') {
      const other = (await this.list()).find(
        (l) => l.id !== clean.id && l.countryCode === clean.countryCode && l.kind === clean.kind,
      );
      if (other) throw new DuplicateListError(clean.countryCode, clean.kind);
    }
    this.collection.set(clean);
  }

  async remove(id: string): Promise<void> {
    this.collection.delete(id);
  }
}
