import { checkTrip, TRIPS_MAX, type Trip } from '@postcards/core';
import { InvalidRecordError, LocalCollection } from './local-collection';
import { browserLocalStorage, type KeyValueStorage } from './storage';

/** localStorage key for trips (Phase 3 spec §4). */
export const TRIPS_STORAGE_KEY = 'postcards.trips.v1';

export class TripLimitError extends Error {
  constructor() {
    super(`At most ${TRIPS_MAX} trips`);
    this.name = 'TripLimitError';
  }
}

/** The user's trips, with their stops, flights and expenses (Phase 3 spec §4). */
export interface TripsRepository {
  list(): Promise<Trip[]>;
  /** Inserts the trip or replaces the one with the same id; a new one beyond 200 is rejected. */
  upsert(trip: Trip): Promise<void>;
  remove(id: string): Promise<void>;
}

/** A deep copy; trips are plain JSON. */
const copy = (trip: Trip): Trip => JSON.parse(JSON.stringify(trip)) as Trip;

export class LocalTripsRepository implements TripsRepository {
  private readonly collection: LocalCollection<Trip>;

  constructor(getStorage: () => KeyValueStorage | undefined = browserLocalStorage) {
    this.collection = new LocalCollection(
      TRIPS_STORAGE_KEY,
      (input) => {
        const result = checkTrip(input);
        return result.ok ? result.trip : undefined;
      },
      (trip) => trip.id,
      (a, b) => a.updatedAt > b.updatedAt,
      getStorage,
    );
  }

  async list(): Promise<Trip[]> {
    return this.collection.all().map(copy);
  }

  async upsert(trip: Trip): Promise<void> {
    const result = checkTrip(trip);
    if (!result.ok) throw new InvalidRecordError('trip', result.errors);
    if (!this.collection.get(trip.id) && this.collection.all().length >= TRIPS_MAX) {
      throw new TripLimitError();
    }
    this.collection.set(result.trip);
  }

  async remove(id: string): Promise<void> {
    this.collection.delete(id);
  }
}
