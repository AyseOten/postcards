/**
 * @jest-environment node
 */
import { BRAND } from '@postcards/core';
import { themes } from '@postcards/tokens';
import manifest from '../app/manifest';
import { brandIconDataUri, brandIconSvg } from '../lib/brand-icon';
import { config } from '../proxy';

describe('App icon and install manifest', () => {
  it('draws the postmark in the brand colors from the tokens', () => {
    const svg = brandIconSvg();
    expect(svg).toContain(`fill="${themes.light.colors.primary}"`);
    expect(svg).toContain(`stroke="${themes.light.colors.onPrimary}"`);
    expect(svg).toContain('rx="14"');
    // iOS rounds the corners itself.
    expect(brandIconSvg({ rounded: false })).toContain('rx="0"');
    expect(brandIconDataUri()).toMatch(/^data:image\/svg\+xml;base64,/);
  });

  it('lets people add the app to their home screen with its own name and icons', () => {
    const m = manifest();
    expect(m.name).toBe(BRAND.name);
    expect(m.display).toBe('standalone');
    expect(m.icons?.map((icon) => icon.sizes)).toEqual(['192x192', '512x512', '512x512']);
    expect(m.icons?.some((icon) => icon.purpose === 'maskable')).toBe(true);
  });

  it('keeps the icon routes out of the language redirect', () => {
    const pattern = new RegExp(`^${config.matcher[0]}$`);
    expect(pattern.test('/icon/32')).toBe(false);
    expect(pattern.test('/apple-icon')).toBe(false);
    expect(pattern.test('/manifest.webmanifest')).toBe(false);
    expect(pattern.test('/tr/passport')).toBe(true);
    expect(pattern.test('/friends/compare')).toBe(true);
  });
});
