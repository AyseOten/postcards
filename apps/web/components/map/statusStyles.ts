import type { CountryCode, CountryMark } from '@postcards/core';

/** Codes come from our own data, but escape them anyway before putting them in a selector. */
const safe = (code: CountryCode) => code.replace(/[^A-Z]/g, '');

const target = (code: CountryCode) =>
  `path[data-code="${safe(code)}"],[data-code="${safe(code)}"]>circle[data-dot]`;

/**
 * CSS that colors marked places and outlines the selected one (ADR 0009).
 * The map SVG itself never re-renders; only this small style block changes.
 */
export function statusStyles(marks: readonly CountryMark[], selected?: CountryCode): string {
  const rules = marks.map(
    (mark) =>
      `${target(mark.countryCode)}{fill:var(--status-${mark.status}-map-fill);stroke:var(--status-${mark.status}-map-stroke);stroke-width:1.5px;vector-effect:non-scaling-stroke}`,
  );
  if (selected) {
    rules.push(
      `${target(selected)}{stroke:var(--color-focus-ring);stroke-width:3px;vector-effect:non-scaling-stroke}`,
    );
  }
  return rules.join('\n');
}
