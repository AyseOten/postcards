/**
 * App identity in one place (ARCHITECTURE.md §5, SPEC.md §5.15). The name is a working name;
 * renaming the app changes this file and the i18n strings only. The slogan ("Dünyanı
 * renklendir!" / "Color your world!") is in i18n as `app.slogan`, kept for later use. Components never hard-code
 * these values (enforced by eslint.ui-rules.mjs).
 */
export const BRAND = {
  /** Display name, used in titles, headers and share cards. */
  name: 'Postcards',
  /** Short name for the home screen and tight spaces. */
  shortName: 'Postcards',
  /** Production domain, without protocol. */
  domain: 'postcardsfrom.world',
  /** Instagram handle, without "@". */
  instagram: 'postcards.fromworld',
  /**
   * Where people write about their data and the terms (privacy page, App Store listing): the
   * app's own mailbox, opened by the owner (2026-12-10). A mailbox on the domain can replace it
   * later; only this line changes.
   */
  contactEmail: 'postcardsofworld@gmail.com',
} as const;

export type Brand = typeof BRAND;

/** Absolute site URL, e.g. for link previews and share cards. */
export function siteUrl(path = '/'): string {
  return `https://${BRAND.domain}${path.startsWith('/') ? path : `/${path}`}`;
}
