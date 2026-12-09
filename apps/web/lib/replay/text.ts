import { getPlaceName, type ReplayLine } from '@postcards/core';
import { format, type Locale, type Messages } from '@postcards/i18n';

/**
 * A Replay line in the user's language (Replay spec §5.3): templates only, no AI. Country names
 * come from our own data, so nothing is invented or misspelled.
 */
export function replayLineText(line: ReplayLine, messages: Messages, locale: Locale): string {
  const t = messages.replay.lines;
  const number = new Intl.NumberFormat(locale);
  const country = (code: string) => getPlaceName(code)?.[locale] ?? code;
  switch (line.key) {
    case 'opening':
      return format(t.opening, { year: line.params.year });
    case 'countries':
      return format(line.params.count === 1 ? t.countriesOne : t.countries, {
        count: number.format(line.params.count),
        continents: number.format(line.params.continents),
        continentWord: line.params.continents === 1 ? t.continentOne : t.continentMany,
      });
    case 'firstTime':
      return line.params.more > 0
        ? format(t.firstTimeMore, { country: country(line.params.country), more: line.params.more })
        : format(t.firstTime, { country: country(line.params.country) });
    case 'longestFlight':
      return format(t.longestFlight, {
        from: country(line.params.fromCountry),
        to: country(line.params.toCountry),
        km: number.format(line.params.km),
      });
    case 'daysAway':
      return format(line.params.days === 1 ? t.daysAwayOne : t.daysAway, {
        days: number.format(line.params.days),
      });
    case 'ending':
      return t.ending;
  }
}
