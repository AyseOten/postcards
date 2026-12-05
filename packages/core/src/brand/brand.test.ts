import { BRAND, siteUrl } from './index';

describe('BRAND (SPEC.md §5.15)', () => {
  it('has a name, a short name, a domain without protocol and a handle without @', () => {
    expect(BRAND.name.length).toBeGreaterThan(0);
    expect(BRAND.shortName.length).toBeLessThanOrEqual(12);
    expect(BRAND.domain).not.toMatch(/^https?:|\//);
    expect(BRAND.instagram).not.toMatch(/^@/);
  });

  it('builds absolute URLs on the brand domain', () => {
    expect(siteUrl('/tr/compare')).toBe(`https://${BRAND.domain}/tr/compare`);
    expect(siteUrl('en')).toBe(`https://${BRAND.domain}/en`);
    expect(siteUrl()).toBe(`https://${BRAND.domain}/`);
  });
});
