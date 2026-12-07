import {
  checkPostcard,
  POSTCARDS_PER_COUNTRY_MAX,
  sortPostcards,
  type Postcard,
} from '@postcards/core';
import { InvalidRecordError, LocalCollection } from './local-collection';
import { browserLocalStorage, type KeyValueStorage } from './storage';

/** localStorage key for memories (Phase 2 spec §4, §5.8). */
export const POSTCARDS_STORAGE_KEY = 'postcards.postcards.v1';

export class PostcardLimitError extends Error {
  constructor(readonly countryCode: string) {
    super(`${countryCode} already has ${POSTCARDS_PER_COUNTRY_MAX} memories`);
    this.name = 'PostcardLimitError';
  }
}

/**
 * The user's memories ("Anıların", ADR 0023). The UI only talks to this interface. Memories are
 * kept while a country is not visited; the UI hides them (`canKeepMemories` in core).
 */
export interface PostcardsRepository {
  /** All memories, newest first (`sortPostcards`). */
  list(): Promise<Postcard[]>;
  /**
   * Inserts the memory or replaces the one with the same id. A new memory beyond 50 for one
   * country is rejected with `PostcardLimitError`.
   */
  upsert(postcard: Postcard): Promise<void>;
  remove(id: string): Promise<void>;
  /** True when the memory is safely stored, not only kept for this session. */
  isStored(id: string): Promise<boolean>;
}

const copy = (postcard: Postcard): Postcard => ({
  ...postcard,
  ...(postcard.companions ? { companions: [...postcard.companions] } : {}),
});

export class LocalPostcardsRepository implements PostcardsRepository {
  private readonly collection: LocalCollection<Postcard>;

  constructor(getStorage: () => KeyValueStorage | undefined = browserLocalStorage) {
    this.collection = new LocalCollection(
      POSTCARDS_STORAGE_KEY,
      (input) => {
        const result = checkPostcard(input);
        return result.ok ? result.postcard : undefined;
      },
      (postcard) => postcard.id,
      (a, b) => a.updatedAt > b.updatedAt,
      getStorage,
    );
  }

  async list(): Promise<Postcard[]> {
    return sortPostcards(this.collection.all()).map(copy);
  }

  async upsert(postcard: Postcard): Promise<void> {
    const result = checkPostcard(postcard);
    if (!result.ok) throw new InvalidRecordError('postcard', result.errors);
    const clean = result.postcard;
    if (!this.collection.get(clean.id)) {
      const count = this.collection.all().filter((p) => p.countryCode === clean.countryCode).length;
      if (count >= POSTCARDS_PER_COUNTRY_MAX) throw new PostcardLimitError(clean.countryCode);
    }
    this.collection.set(clean);
  }

  async remove(id: string): Promise<void> {
    this.collection.delete(id);
  }

  async isStored(id: string): Promise<boolean> {
    return this.collection.isStored(id);
  }
}
