import {
  createLocalRepositories,
  HttpCommunityRatingsRepository,
  type CommunityRatingsRepository,
  LocalPreferencesRepository,
  LocalRatesRepository,
  LocalWeatherRepository,
  IndexedDbDocumentsRepository,
  type DocumentsRepository,
  noAccount,
  SupabaseAccountRepository,
  type AccountRepository,
  type RemoteTables,
  type ListsRepository,
  type MarksRepository,
  type PostcardsRepository,
  type PreferencesRepository,
  type RatesRepository,
  type WeatherRepository,
  type RatingsRepository,
  type TripsRepository,
} from '@postcards/data';
import { supabaseTables } from './remote-tables';
import { browserSupabase } from './supabase';

/**
 * The repositories the web app uses. Components get them from here (or as props in tests)
 * and never touch storage directly (CLAUDE.md). Phase 4 adds the account and keeps it in step.
 */
export const preferencesRepository: PreferencesRepository = new LocalPreferencesRepository();

/**
 * The five synced collections (ADR 0035: the same wiring as the phone). Old country notes move
 * into memories before the first read (ADR 0023). Every save and removal through these is noted
 * in `syncOutbox` (Phase 4 sync spec, ADR 0034); the raw stores in `localStores` are not, so
 * the first-sign-in upload and "Bu cihazdaki verileri sil" never send anything back by themselves.
 */
const stores = createLocalRepositories();

export const syncOutbox = stores.outbox;
const raw = stores.raw;

export const marksRepository: MarksRepository = stores.marks;
export const postcardsRepository: PostcardsRepository = stores.postcards;
/** The user's own country ratings (Phase 2 spec §5.2). */
export const ratingsRepository: RatingsRepository = stores.ratings;
/** Everyone's averages per country, from /api/community-ratings (Phase 2 spec §6). */
export const communityRatingsRepository: CommunityRatingsRepository =
  new HttpCommunityRatingsRepository();
/** The user's lists and routes (Phase 2 spec §5.3). */
export const listsRepository: ListsRepository = stores.lists;
/** The user's trips, with stops, flights and spending (Phase 3 spec §4). */
export const tripsRepository: TripsRepository = stores.trips;

/** Trip documents, in IndexedDB on this device only (Phase 3.5 spec §5.4). */
export const documentsRepository: DocumentsRepository = new IndexedDbDocumentsRepository();

/** The last ECB exchange rates, for spending totals offline (Phase 3 spec §5.6). */
export const ratesRepository: RatesRepository = new LocalRatesRepository();

/** The last forecasts per place, for offline use (Phase 3.5 spec §5.5). */
export const weatherRepository: WeatherRepository = new LocalWeatherRepository();

let account: AccountRepository | undefined;

/**
 * The optional account (Phase 4 spec §5.2). In the browser with Supabase keys it signs in with
 * Google or Apple; on the server and in guest-only builds it is `noAccount` (hidden UI).
 */
export function accountRepository(): AccountRepository {
  if (!account) {
    const client = browserSupabase();
    account = client ? new SupabaseAccountRepository(client) : noAccount;
  }
  return account;
}

/** The signed-in user's tables in the account, or undefined without a backend (§5.2). */
export function accountTables(): RemoteTables | undefined {
  const client = browserSupabase();
  return client ? supabaseTables(client) : undefined;
}

/** This device's stores, for the first sign-in upload (Phase 4 spec §5.2). */
export const localStores = {
  marks: raw.marks,
  ratings: raw.ratings,
  lists: raw.lists,
  memories: raw.postcards,
  trips: raw.trips,
  documents: documentsRepository,
};
