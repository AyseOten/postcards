/**
 * Locale helpers shared by web and mobile (ARCHITECTURE.md §5, SPEC.md §5.14).
 * Pure functions: no browser or Node APIs.
 */
import { DEFAULT_LOCALE, LOCALES, isLocale, type Locale } from './locales';

/** Each language's name in that language, for the language switch. */
export const LOCALE_NAMES: Record<Locale, string> = {
  tr: 'Türkçe',
  en: 'English',
};

/** Right-to-left scripts. None are supported yet; listed so `dir` is right when one is added. */
const RTL_LANGUAGES = new Set(['ar', 'fa', 'he', 'ur']);

/** Text direction for the `dir` attribute. */
export function getDirection(locale: string): 'ltr' | 'rtl' {
  return RTL_LANGUAGES.has(locale.toLowerCase().split('-')[0] ?? '') ? 'rtl' : 'ltr';
}

/**
 * Picks the best supported locale from an Accept-Language header, e.g.
 * "en-GB,en;q=0.9,tr;q=0.8" → "en". Order follows the q-values; ties keep header order.
 * Falls back to the default locale.
 */
export function matchLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const ranked = acceptLanguage
    .split(',')
    .map((part, index) => {
      const [tag = '', ...params] = part.trim().split(';');
      const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
      const quality = q ? Number(q.slice(2)) : 1;
      return { tag: tag.toLowerCase(), quality: Number.isFinite(quality) ? quality : 0, index };
    })
    .filter((entry) => entry.tag && entry.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const { tag } of ranked) {
    const base = tag.split('-')[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

export { LOCALES };
