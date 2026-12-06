import { themes } from '@postcards/tokens';

/**
 * The app icon (favicon, home screen, install): the header's postmark (a round stamp with wavy
 * cancel lines) in the brand's paper color on its terracotta. Lines are thicker than in the
 * header so the mark still reads at 16 px. Colors come from the tokens.
 */
export function brandIconSvg({ rounded = true }: { rounded?: boolean } = {}): string {
  const { primary, onPrimary } = themes.light.colors;
  const corner = rounded ? 14 : 0;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
    `<rect width="64" height="64" rx="${corner}" fill="${primary}"/>`,
    `<g fill="none" stroke="${onPrimary}" stroke-linecap="round">`,
    // Everything stays inside the maskable safe circle (radius 40 % from the centre).
    '<circle cx="24" cy="32" r="13" stroke-width="4.5"/>',
    '<circle cx="24" cy="32" r="6.5" stroke-width="2.6" stroke-linecap="butt" stroke-dasharray="3 2.2"/>',
    '<path stroke-width="3.6" d="M42 25.5c2.4-1.9 4.3-1.9 6.7 0s4.3 1.9 6.7 0M42 32.5c2.4-1.9 4.3-1.9 6.7 0s4.3 1.9 6.7 0M42 39.5c2.4-1.9 4.3-1.9 6.7 0s4.3 1.9 6.7 0"/>',
    '</g>',
    '</svg>',
  ].join('');
}

/** The icon as a data URI, for next/og image routes. */
export function brandIconDataUri(options?: { rounded?: boolean }): string {
  return `data:image/svg+xml;base64,${Buffer.from(brandIconSvg(options)).toString('base64')}`;
}
