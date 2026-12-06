import { NextResponse, type NextRequest } from 'next/server';
import { LOCALE_COOKIE, localeFromPath, resolveLocale } from './lib/locale';

const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Language routing (ADR 0016): every page lives under /tr or /en.
 * - A path without a locale is redirected to the stored or browser language.
 * - Visiting a locale path remembers it, so the language switch is remembered.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const stored = request.cookies.get(LOCALE_COOKIE)?.value;
  const current = localeFromPath(pathname);

  if (current) {
    const response = NextResponse.next();
    if (stored !== current) {
      response.cookies.set(LOCALE_COOKIE, current, {
        path: '/',
        maxAge: ONE_YEAR,
        sameSite: 'lax',
      });
    }
    return response;
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${resolveLocale(stored, request.headers.get('accept-language'))}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Pages only: skip Next.js internals, API routes, the generated icons (/icon/32,
  // /apple-icon) and files such as manifest.webmanifest.
  matcher: ['/((?!_next|api|icon(?:/|$)|apple-icon(?:/|$)|.*\\..*).*)'],
};
