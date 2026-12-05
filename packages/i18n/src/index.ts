import { en } from './en';
import { tr } from './tr';
import type { Messages } from './types';

export type { Messages } from './types';

import { DEFAULT_LOCALE, type Locale } from './locales';

export { DEFAULT_LOCALE, LOCALES, isLocale, type Locale } from './locales';
export { LOCALE_NAMES, getDirection, matchLocale } from './locale';

const messages: Record<Locale, Messages> = { tr, en };

/**
 * Fills {name} placeholders: format('{place}, {status}', { place: 'Japonya', status: 'Gittim' }).
 * Unknown placeholders are left as they are, so a missing value is visible, not silently empty.
 */
export function format(
  template: string,
  values: Readonly<Record<string, string | number>>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

export function getMessages(locale: Locale = DEFAULT_LOCALE): Messages {
  return messages[locale];
}
