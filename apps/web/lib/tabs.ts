import type { Locale } from '@postcards/i18n';

/** The five tabs (ARCHITECTURE.md §3, SPEC.md §5.13), in order. */
export const TABS = [
  { id: 'map', segment: '' },
  { id: 'trips', segment: 'trips' },
  { id: 'explore', segment: 'explore' },
  { id: 'friends', segment: 'friends' },
  { id: 'passport', segment: 'passport' },
] as const;

export type TabId = (typeof TABS)[number]['id'];

export function tabHref(locale: Locale, tab: TabId): string {
  const segment = TABS.find((t) => t.id === tab)?.segment ?? '';
  return segment ? `/${locale}/${segment}` : `/${locale}`;
}

/** Pages outside a tab's folder that belong to it: a shared list ("/tr/l?…") is a friend's. */
const OTHER_SEGMENTS: Readonly<Record<string, TabId>> = { l: 'friends' };

/** The tab a path belongs to: "/tr/passport/x" → "passport"; "/tr" → "map". */
export function tabFromPath(pathname: string): TabId {
  const segment = pathname.split('/')[2] ?? '';
  return (
    TABS.find((t) => t.segment === segment && segment !== '')?.id ??
    OTHER_SEGMENTS[segment] ??
    'map'
  );
}
