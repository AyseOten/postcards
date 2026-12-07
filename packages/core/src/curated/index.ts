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

/**
 * The visa note for a passport (Turkish only for now, Phase 2 spec §5.7a), shown in "Kısaca".
 */
export function getVisaTip(
  code: CountryCode,
  passport: CountryCode = 'TR',
): CuratedTip | undefined {
  return CURATED_TIPS.find(
    (t) => t.countryCode === code && t.topic === 'visa' && t.passport === passport,
  );
}

/** A country's tips, visa first, then by topic. */
export function getCuratedTips(code: CountryCode): CuratedTip[] {
  return CURATED_TIPS.filter((t) => t.countryCode === code).sort(
    (a, b) => TIP_TOPICS.indexOf(a.topic) - TIP_TOPICS.indexOf(b.topic),
  );
}
