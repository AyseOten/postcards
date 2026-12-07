import type { CountryCode } from '../types';
import { CURATED_LISTS, CURATED_TIPS } from './content';
import { TIP_TOPICS, type CuratedList, type CuratedTip } from './types';

export * from './types';
export { CURATED_LISTS, CURATED_TIPS } from './content';

/** A country's curated lists, in list order: buy, eat, see. */
export function getCuratedLists(code: CountryCode): CuratedList[] {
  const order = ['buy', 'eat', 'see'];
  return CURATED_LISTS.filter((l) => l.countryCode === code).sort(
    (a, b) => order.indexOf(a.kind) - order.indexOf(b.kind),
  );
}

/** A country's tips, visa first, then by topic. */
export function getCuratedTips(code: CountryCode): CuratedTip[] {
  return CURATED_TIPS.filter((t) => t.countryCode === code).sort(
    (a, b) => TIP_TOPICS.indexOf(a.topic) - TIP_TOPICS.indexOf(b.topic),
  );
}
