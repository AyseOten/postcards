import { LocalListsRepository, type ListsRepository } from './lists-repository';
import { LocalMarksRepository } from './local-marks-repository';
import type { MarksRepository } from './marks-repository';
import { withNotesMigrated } from './migrate-notes';
import { LocalPostcardsRepository, type PostcardsRepository } from './postcards-repository';
import { LocalRatingsRepository, type RatingsRepository } from './ratings-repository';
import { browserLocalStorage, type KeyValueStorage } from './storage';
import { SyncOutbox, withOutbox } from './sync-outbox';
import { LocalTripsRepository, type TripsRepository } from './trips-repository';

/** The five synced collections as stored on this device. */
export interface RawStores {
  marks: MarksRepository;
  postcards: PostcardsRepository;
  ratings: RatingsRepository;
  lists: ListsRepository;
  trips: TripsRepository;
}

export interface LocalRepositories extends RawStores {
  /** Changes the account has not received yet (ADR 0034). */
  outbox: SyncOutbox;
  /**
   * The same stores without the outbox: the first-sign-in upload and "Bu cihazdaki verileri
   * sil" use these, so they never send anything back by themselves.
   */
  raw: RawStores;
}

/**
 * The device's repositories, wired the same way on web and mobile (ADR 0035): old country notes
 * move into memories before the first read (ADR 0023), and every save and removal through the
 * returned repositories is noted in the outbox with its account table and key (ADR 0034).
 * Only the storage differs: localStorage on the web, a synchronous store on the phone.
 */
export function createLocalRepositories(
  getStorage: () => KeyValueStorage | undefined = browserLocalStorage,
): LocalRepositories {
  const migrated = withNotesMigrated(
    new LocalMarksRepository(getStorage),
    new LocalPostcardsRepository(getStorage),
  );
  const raw: RawStores = {
    marks: migrated.marks,
    postcards: migrated.postcards,
    ratings: new LocalRatingsRepository(getStorage),
    lists: new LocalListsRepository(getStorage),
    trips: new LocalTripsRepository(getStorage),
  };
  const outbox = new SyncOutbox(getStorage);
  return {
    outbox,
    raw,
    marks: withOutbox(raw.marks, 'country_marks', (m) => m.countryCode, outbox),
    postcards: withOutbox(raw.postcards, 'memories', (p) => p.id, outbox),
    ratings: withOutbox(raw.ratings, 'ratings', (r) => r.countryCode, outbox),
    lists: withOutbox(raw.lists, 'travel_lists', (l) => l.id, outbox),
    trips: withOutbox(raw.trips, 'trips', (t) => t.id, outbox),
  };
}
