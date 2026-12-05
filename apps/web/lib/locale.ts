import { isLocale, matchLocale, type Locale } from '@postcards/i18n';

/** Remembers the language the user last used (ADR 0016). Set by proxy.ts, read on "/". */
export const LOCALE_COOKIE = 'postcards.locale';

/** The locale at the start of a path: "/en/passport" → "en"; "/" or "/xx" → undefined. */
export function localeFromPath(pathname: string): Locale | undefined {
  const first = pathname.split('/')[1];
  return isLocale(first) ? first : undefined;
}

/** A stored choice wins; otherwise the browser's languages decide (SPEC.md §5.14). */
export function resolveLocale(cookie: string | undefined, acceptLanguage: string | null): Locale {
  return isLocale(cookie) ? cookie : matchLocale(acceptLanguage);
}

/** The same page in another language: ("/tr/passport", "en") → "/en/passport". */
export function switchLocalePath(pathname: string, locale: Locale): string {
  const rest = localeFromPath(pathname) ? pathname.split('/').slice(2).join('/') : '';
  return rest ? `/${locale}/${rest}` : `/${locale}`;
}
