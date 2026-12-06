import { checkRating, isEmptyRating, type CountryCode, type CountryRating } from '@postcards/core';
import { InvalidRecordError, LocalCollection } from './local-collection';
import { browserLocalStorage, type KeyValueStorage } from './storage';

/** localStorage key for ratings (Phase 2 spec §4). Bump the version if the shape changes. */
export const RATINGS_STORAGE_KEY = 'postcards.ratings.v1';

/**
 * The user's own country ratings. The UI only talks to this interface.
 * Ratings are stored even while a country is not visited, so undo brings them back; the UI shows
 * them through `visibleRatings` from core.
 */
export interface RatingsRepository {
  list(): Promise<CountryRating[]>;
  /** Inserts or replaces the country's rating. A rating with no scores removes it. */
  upsert(rating: CountryRating): Promise<void>;
  remove(code: CountryCode): Promise<void>;
}

export class LocalRatingsRepository implements RatingsRepository {
  private readonly collection: LocalCollection<CountryRating>;

  constructor(getStorage: () => KeyValueStorage | undefined = browserLocalStorage) {
    this.collection = new LocalCollection(
      RATINGS_STORAGE_KEY,
      (input) => {
        const result = checkRating(input);
        return result.ok && !isEmptyRating(result.rating) ? result.rating : undefined;
      },
      (rating) => rating.countryCode,
      (a, b) => a.updatedAt > b.updatedAt,
      getStorage,
    );
  }

  async list(): Promise<CountryRating[]> {
    return this.collection
      .all()
      .sort((a, b) => a.countryCode.localeCompare(b.countryCode))
      .map((r) => ({ ...r, scores: { ...r.scores } }));
  }

  async upsert(rating: CountryRating): Promise<void> {
    const result = checkRating(rating);
    if (!result.ok) throw new InvalidRecordError('rating', result.errors);
    if (isEmptyRating(result.rating)) this.collection.delete(result.rating.countryCode);
    else this.collection.set(result.rating);
  }

  async remove(code: CountryCode): Promise<void> {
    this.collection.delete(code);
  }
}
