import { isMarkable } from '../countries';
import type { CountryCode, CountryMark } from '../types';

/**
 * Rating categories (Phase 2 spec §5.2). The order is the order on screen: the first four are
 * open on phones, the rest behind "5 başlık daha".
 */
export const RATING_CATEGORIES = [
  'shopping',
  'nature',
  'food',
  'culture',
  'budget',
  'transport',
  'kids',
  'cleanliness',
  'safety',
] as const;

export type RatingCategory = (typeof RATING_CATEGORIES)[number];

export const RATING_SCORES = [1, 2, 3, 4, 5] as const;

export type RatingScore = (typeof RATING_SCORES)[number];

/** The user's own ratings for one country. Every category is optional. */
export interface CountryRating {
  countryCode: CountryCode;
  scores: Partial<Record<RatingCategory, RatingScore>>;
  /** ISO 8601 timestamp of the last change. */
  updatedAt: string;
}

export function isRatingCategory(value: unknown): value is RatingCategory {
  return typeof value === 'string' && (RATING_CATEGORIES as readonly string[]).includes(value);
}

export function isRatingScore(value: unknown): value is RatingScore {
  return typeof value === 'number' && (RATING_SCORES as readonly number[]).includes(value);
}

/** Only a country the user has been to can be rated: visited or lived, never wishlist (§5.2). */
export function canRate(mark: Pick<CountryMark, 'status'> | undefined): boolean {
  return mark?.status === 'visited' || mark?.status === 'lived';
}

export type RatingError =
  'not-an-object' | 'unknown-country' | 'invalid-scores' | 'invalid-score' | 'invalid-updated-at';

export type RatingCheck =
  { ok: true; rating: CountryRating } | { ok: false; errors: RatingError[] };

/**
 * Validates anything that claims to be a rating (stored data, later API data) and returns a clean
 * copy. Unknown categories are dropped, so a category removed in a later version does not make
 * old data invalid. A score outside 1–5 is an error.
 */
export function checkRating(input: unknown): RatingCheck {
  if (typeof input !== 'object' || input === null) return { ok: false, errors: ['not-an-object'] };
  const { countryCode, scores, updatedAt } = input as Record<string, unknown>;
  const errors: RatingError[] = [];

  if (typeof countryCode !== 'string' || !isMarkable(countryCode)) errors.push('unknown-country');
  if (typeof updatedAt !== 'string' || Number.isNaN(Date.parse(updatedAt))) {
    errors.push('invalid-updated-at');
  }
  const clean: CountryRating['scores'] = {};
  if (typeof scores !== 'object' || scores === null || Array.isArray(scores)) {
    errors.push('invalid-scores');
  } else {
    for (const [category, score] of Object.entries(scores)) {
      if (!isRatingCategory(category)) continue;
      if (!isRatingScore(score)) {
        errors.push('invalid-score');
        break;
      }
      clean[category] = score;
    }
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    rating: { countryCode: countryCode as string, scores: clean, updatedAt: updatedAt as string },
  };
}

/** True when no category has a score; such a rating is removed instead of stored. */
export function isEmptyRating(rating: Pick<CountryRating, 'scores'>): boolean {
  return Object.keys(rating.scores).length === 0;
}

/**
 * The rating after a tap on `score` in `category` (§5.2): the tapped score is set, and tapping
 * the current score clears it. Returns a new object; `undefined` when no score is left.
 */
export function tapScore(
  rating: CountryRating | undefined,
  countryCode: CountryCode,
  category: RatingCategory,
  score: RatingScore,
  now: Date,
): CountryRating | undefined {
  const cleared = rating?.scores[category] === score;
  const scores = Object.fromEntries(
    Object.entries({ ...rating?.scores, [category]: score }).filter(
      ([key]) => !(cleared && key === category),
    ),
  ) as CountryRating['scores'];
  const next = { countryCode, scores, updatedAt: now.toISOString() };
  return isEmptyRating(next) ? undefined : next;
}

/**
 * Ratings to show: only for countries that are visited or lived right now. Ratings of a country
 * whose mark was removed or changed to wishlist are kept in storage but hidden, so undo or
 * marking it again brings them back (§5.2).
 */
export function visibleRatings(
  ratings: readonly CountryRating[],
  marks: readonly CountryMark[],
): CountryRating[] {
  const rateable = new Set(marks.filter((m) => canRate(m)).map((m) => m.countryCode));
  return ratings.filter((r) => rateable.has(r.countryCode) && !isEmptyRating(r));
}

/** A favourite needs at least this score: a 3 is fine, not a favourite. */
export const FAVOURITE_MIN_SCORE = 4;

export interface Favourite {
  category: RatingCategory;
  countryCode: CountryCode;
  score: RatingScore;
}

/**
 * "Favorilerin" in the Passport (Phase 2 spec §5.2): the best-rated country per category, among
 * countries visited or lived in now, with a score of 4 or 5. Ties go to the more recently rated
 * country. Categories without one are left out; the order is RATING_CATEGORIES.
 */
export function favouriteCountries(
  ratings: readonly CountryRating[],
  marks: readonly CountryMark[],
): Favourite[] {
  const visible = visibleRatings(ratings, marks);
  const favourites: Favourite[] = [];
  for (const category of RATING_CATEGORIES) {
    let best: CountryRating | undefined;
    for (const rating of visible) {
      const score = rating.scores[category];
      if (score === undefined || score < FAVOURITE_MIN_SCORE) continue;
      const bestScore = best?.scores[category] ?? 0;
      if (
        !best ||
        score > bestScore ||
        (score === bestScore && rating.updatedAt > best.updatedAt)
      ) {
        best = rating;
      }
    }
    const score = best?.scores[category];
    if (best && score) favourites.push({ category, countryCode: best.countryCode, score });
  }
  return favourites;
}

/** The mean of a rating's scores (2026-12-08 design: "Ort. 4,3"), or undefined with none. */
export function averageScore(rating: CountryRating | undefined): number | undefined {
  const values = Object.values(rating?.scores ?? {}).filter(
    (v): v is RatingScore => typeof v === 'number',
  );
  if (values.length === 0) return undefined;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}
export * from './community';
