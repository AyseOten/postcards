import { listShareQuery, type SharedList } from '@postcards/core';

/**
 * Where list links point. No language in the path: the proxy sends the friend to their own
 * language (ADR 0016), like compare links.
 */
export const LIST_PATH = '/l';

/** The full link to share, e.g. https://…/l?v=1&d=eyJjIjoiSlAi… */
export function listUrl(origin: string, shared: SharedList): string {
  return `${origin}${LIST_PATH}?${listShareQuery(shared)}`;
}
