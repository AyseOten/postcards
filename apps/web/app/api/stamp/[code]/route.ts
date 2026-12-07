import { getStampShape, listMarkable } from '@postcards/core';

/**
 * A country's outline as a small SVG, for its passport stamp (Phase 1 spec §5.5). Built once at
 * build time for every country with a shape; the stamp uses it as a mask and fills it with its
 * ink, so only the user's own stamps are loaded.
 */
export const dynamic = 'force-static';

export function generateStaticParams() {
  return listMarkable()
    .filter((c) => getStampShape(c.code))
    .map((c) => ({ code: c.code.toLowerCase() }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const shape = getStampShape(code.toUpperCase());
  if (!shape) return new Response('Not found', { status: 404 });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${shape.viewBox}" preserveAspectRatio="xMidYMid meet"><path d="${shape.d}" fill="#000" fill-rule="evenodd"/></svg>`;
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
