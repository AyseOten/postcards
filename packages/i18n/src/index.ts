import { en } from './en';
import { tr } from './tr';
import type { Messages } from './types';

export type { Messages } from './types';

export const LOCALES = ['tr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'tr';

const messages: Record<Locale, Messages> = { tr, en };

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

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
