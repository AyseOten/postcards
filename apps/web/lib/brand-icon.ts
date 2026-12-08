import { themes } from '@postcards/tokens';

/**
 * The app icon (favicon, home screen, install): the header's globe, white on navy, drawn a
 * little bolder so it still reads at 16 px. Colors come from the tokens.
 */
export function brandIconSvg({ rounded = true }: { rounded?: boolean } = {}): string {
  const { primary, onPrimary } = themes.light.colors;
  const corner = rounded ? 14 : 0;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
    `<rect width="64" height="64" rx="${corner}" fill="${primary}"/>`,
    `<g fill="none" stroke="${onPrimary}" stroke-width="3.4" stroke-linecap="round">`,
    // Everything stays inside the maskable safe circle (radius 40 % from the centre).
    '<circle cx="32" cy="32" r="19"/>',
    '<ellipse cx="32" cy="32" rx="8.5" ry="19"/>',
    '<path d="M13 32h38M16.8 21.5h30.4M16.8 42.5h30.4"/>',
    '</g>',
    '</svg>',
  ].join('');
}

/** The icon as a data URI, for next/og image routes. */
export function brandIconDataUri(options?: { rounded?: boolean }): string {
  return `data:image/svg+xml;base64,${Buffer.from(brandIconSvg(options)).toString('base64')}`;
}
