import { retirableAutoTrips } from '@postcards/core';
import type { PostcardsRepository } from './postcards-repository';
import { browserLocalStorage, type KeyValueStorage } from './storage';
import type { TripsRepository } from './trips-repository';

/** Set once the old automatic trips were removed on this device. */
export const AUTO_TRIPS_RETIRED_KEY = 'postcards.autoTripsRetired.v1';

/**
 * Removes, once per device, the trips the old automatic marking made that nobody touched
 * (ADR 0032, revised 2026-12-10): their countries show as suggestions on Seyahatler instead.
 * Through the UI's repositories, so the removals reach the account and the other devices. A
 * failure leaves the flag unset, and it is tried again next time. Returns how many went.
 */
export async function retireAutoTripsOnce(
  trips: TripsRepository,
  postcards: PostcardsRepository,
  getStorage: () => KeyValueStorage | undefined = browserLocalStorage,
): Promise<number> {
  const storage = getStorage();
  try {
    if (!storage || storage.getItem(AUTO_TRIPS_RETIRED_KEY)) return 0;
  } catch {
    return 0;
  }
  const retire = retirableAutoTrips(await trips.list(), await postcards.list());
  for (const trip of retire) await trips.remove(trip.id);
  storage.setItem(AUTO_TRIPS_RETIRED_KEY, '1');
  return retire.length;
}
