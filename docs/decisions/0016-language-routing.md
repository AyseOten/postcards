# 0016 – Language in the URL, detected on first visit

- **Status:** accepted
- **Date:** 2026-12-05

## Context

SPEC.md §5.14 requires automatic language detection, a language switch that is always available and remembered, and an architecture that can carry right-to-left languages. Shared pages (compare links, later shared lists) must open in a language that suits them and must be indexable per language.

## Decision

1. **The language is part of the URL:** `/tr/...` and `/en/...` (`app/[lang]`). Each language is built as static HTML (`generateStaticParams`, `dynamicParams = false`), so the map stays a static page.
2. **First visit:** `proxy.ts` (Next.js 16's name for middleware) redirects a path without a language, for example `/`:
   - to the language stored in the `postcards.locale` cookie, if it is supported;
   - otherwise to the best match from the browser's `Accept-Language` header (`matchLocale` in `@postcards/i18n`);
   - otherwise to Turkish.
3. **Remembering:** visiting a language path stores that language in the cookie (one year, `SameSite=Lax`). The language switch is a pair of links to the same page in the other language, so choosing a language is remembered without client-side storage.
   - This is a server routing cookie, not app data, so it does not go through a repository. Theme and marks still do.
4. **Messages on the client:** the layout passes only the current language's messages to an `I18nProvider`, so other languages are not sent to the browser. Server components call `getMessages(locale)`.
5. **Direction:** `<html lang dir>` comes from `getDirection(locale)`. New and changed styles use logical properties (`margin-inline`, `inset-inline-start`), so adding Arabic later needs translations, not layout changes.
6. **Language names** are shown in their own language ("Türkçe", "English"), with `lang` and `hreflang` on each link.

## Alternatives

- **Language only in client storage:** the server would render the default language first and the page would flash or re-render; search engines would see one language.
- **An i18n library (next-intl and similar):** more than we need for two languages and a flat message object; can be reconsidered when plurals and many languages arrive.

## Consequences

- Every new page goes under `app/[lang]`. Links inside the app include the language.
- A shared link keeps the sender's language; the receiver can switch with one tap.
