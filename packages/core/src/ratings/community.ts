import { isRatingCategory, type RatingCategory } from './index';

/**
 * Community ratings (Phase 2 spec §6, ADR 0037). The server computes them
 * (supabase/migrations/20261212000000_community_ratings.sql); this file holds what the apps need:
 * the shape, a check of the server's answer and the threshold.
 */

/** An average is shown only with at least this many raters (Phase 2 spec §6, rule 2). */
export const COMMUNITY_MIN_RATERS = 20;

/** Everyone's average for one category of one country. */
export interface CommunityScore {
  category: RatingCategory;
  /** Trimmed mean, 1–5, one decimal. */
  average: number;
  raters: number;
}

/**
 * Cleans what the server (or a cache) returned. Unknown categories, averages outside 1–5 and
 * counts below the threshold are dropped, so a bad answer never shows a number it should not.
 * Returns the scores in the order given; anything that is not an array gives [].
 */
export function checkCommunityScores(input: unknown): CommunityScore[] {
  if (!Array.isArray(input)) return [];
  const clean: CommunityScore[] = [];
  for (const item of input) {
    if (typeof item !== 'object' || item === null) continue;
    const { category, average, raters } = item as Record<string, unknown>;
    const avg = typeof average === 'string' ? Number(average) : average;
    if (!isRatingCategory(category)) continue;
    if (typeof avg !== 'number' || !Number.isFinite(avg) || avg < 1 || avg > 5) continue;
    if (typeof raters !== 'number' || !Number.isInteger(raters) || raters < COMMUNITY_MIN_RATERS) {
      continue;
    }
    if (clean.some((c) => c.category === category)) continue;
    clean.push({ category, average: Math.round(avg * 10) / 10, raters });
  }
  return clean;
}

/** The community score for one category, or undefined when there are not enough ratings yet. */
export function communityScoreFor(
  scores: readonly CommunityScore[],
  category: RatingCategory,
): CommunityScore | undefined {
  return scores.find((s) => s.category === category);
}
