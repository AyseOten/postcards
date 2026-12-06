import {
  LocalListsRepository,
  LocalMarksRepository,
  LocalPreferencesRepository,
  LocalRatingsRepository,
  type ListsRepository,
  type MarksRepository,
  type PreferencesRepository,
  type RatingsRepository,
} from '@postcards/data';

/**
 * The repositories the web app uses. Components get them from here (or as props in tests)
 * and never touch storage directly (CLAUDE.md). v0.2 swaps in Supabase implementations.
 */
export const preferencesRepository: PreferencesRepository = new LocalPreferencesRepository();

export const marksRepository: MarksRepository = new LocalMarksRepository();

/** The user's own country ratings (Phase 2 spec §5.2). */
export const ratingsRepository: RatingsRepository = new LocalRatingsRepository();

/** The user's lists and routes (Phase 2 spec §5.3). */
export const listsRepository: ListsRepository = new LocalListsRepository();
