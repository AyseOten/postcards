import { compareQuery, type CompareProfile } from '@postcards/core';

/**
 * Where compare links point. No language in the path: the proxy sends the friend to their own
 * language (ADR 0016), and the Friends tab stays highlighted.
 */
export const COMPARE_PATH = '/friends/compare';

/** The full link to share, e.g. https://…/friends/compare?v=1&n=Ay%C5%9Fe&c=JP,TR. */
export function compareUrl(origin: string, profile: CompareProfile): string {
  return `${origin}${COMPARE_PATH}?${compareQuery(profile)}`;
}
