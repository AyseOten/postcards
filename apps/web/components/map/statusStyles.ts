import type { CountryCode, CountryMark } from '@postcards/core';

/** Codes come from our own data, but escape them anyway before putting them in a selector. */
const safe = (code: CountryCode) => code.replace(/[^A-Z]/g, '');

/** Id of the hatch pattern for the wishlist, defined once in MapView (ADR 0018). */
export const WISHLIST_HATCH_ID = 'postcards-wishlist-hatch';

const target = (code: CountryCode) =>
  `path[data-code="${safe(code)}"],[data-code="${safe(code)}"]>circle[data-dot]`;

/**
 * CSS that colors marked places and outlines the selected one (ADR 0009).
 * The map SVG itself never re-renders; only this small style block changes.
 */
export function statusStyles(
  marks: readonly CountryMark[],
  selected?: CountryCode,
  /** The place just marked: it "stamps" onto the map with a short pop (reduced motion: none). */
  fresh?: CountryCode,
): string {
  // Small islands set --mark-stroke / --select-stroke thinner in WorldMap.module.css.
  const rules = marks.map((mark) => {
    const fill =
      mark.status === 'wishlist'
        ? `url(#${WISHLIST_HATCH_ID})`
        : `var(--status-${mark.status}-map-fill)`;
    return `${target(mark.countryCode)}{fill:${fill};stroke:var(--status-${mark.status}-map-stroke);stroke-width:var(--mark-stroke,1.5px);vector-effect:non-scaling-stroke}`;
  });
  if (selected) {
    rules.push(
      `${target(selected)}{stroke:var(--color-focus-ring);stroke-width:var(--select-stroke,3px);vector-effect:non-scaling-stroke}`,
    );
  }
  if (fresh && marks.some((mark) => mark.countryCode === fresh)) {
    rules.push(
      `@media (prefers-reduced-motion:no-preference){${target(fresh)}{transform-box:fill-box;transform-origin:center;animation:postcards-stamp 420ms cubic-bezier(.3,1.6,.5,1)}}`,
      '@keyframes postcards-stamp{0%{transform:scale(.6);opacity:.4}60%{transform:scale(1.12)}100%{transform:scale(1);opacity:1}}',
    );
  }
  return rules.join('\n');
}
