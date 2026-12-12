import { Storage } from 'expo-sqlite/kv-store';
import {
  createLocalRepositories,
  HttpCommunityRatingsRepository,
  LocalPreferencesRepository,
  LocalRatesRepository,
  LocalWeatherRepository,
  syncStoreStorage,
} from '@postcards/data';
import { apiUrl } from './api';
import { PhoneDocumentsRepository } from './documents';

/**
 * The phone's repositories (Phase 6 spec §5, ADR 0035): the same wiring, keys and outbox as the
 * web, on Expo's SQLite key–value store. It reads and writes synchronously like localStorage,
 * so every repository and the sync engine run unchanged, and it works in Expo Go.
 */
export const storage = syncStoreStorage(Storage);

export const stores = createLocalRepositories(() => storage);

/** Language-independent preferences on this phone: home currency (theme and language later). */
export const preferences = new LocalPreferencesRepository(() => storage);

/** The last ECB rates and forecasts, for offline use (Phase 3 spec §5.6, Phase 3.5 spec §5.5). */
export const rates = new LocalRatesRepository(() => storage);
export const weather = new LocalWeatherRepository(() => storage);

/** Trip documents in the app's own folder, on this phone only (spec 3.5 §5.4). */
export const documents = new PhoneDocumentsRepository(() => storage);

/** Everyone's averages per country, from the web's route (Phase 2 spec §6). */
export const communityRatings = new HttpCommunityRatingsRepository((code) =>
  apiUrl(`/api/community-ratings?country=${encodeURIComponent(code)}`),
);
