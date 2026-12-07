/** @jest-environment node */
import { GET, generateStaticParams } from '../app/api/stamp/[code]/route';

const get = (code: string) => GET(new Request('http://x'), { params: Promise.resolve({ code }) });

describe('stamp outline route (Phase 1 spec §5.5)', () => {
  it('serves a country outline as SVG', async () => {
    const response = await get('it');
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('image/svg+xml');
    const body = await response.text();
    expect(body).toMatch(/^<svg [^>]*viewBox="[\d. -]+"/);
    expect(body).toContain('<path d="M');
    // A line drawing, not a filled shape (ADR 0025).
    expect(body).toContain('fill="none"');
    expect(body).toMatch(/stroke-width="[\d.]+"/);
  });

  it('builds one file per country with a shape, and 404s otherwise', async () => {
    const params = generateStaticParams();
    expect(params).toContainEqual({ code: 'jp' });
    expect(params.length).toBeGreaterThan(150);
    expect((await get('zz')).status).toBe(404);
  });
});
