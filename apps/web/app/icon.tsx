import { ImageResponse } from 'next/og';
import { brandIconDataUri } from '../lib/brand-icon';

/** Favicon and install icons, drawn from lib/brand-icon.ts at build time (no image files). */
export function generateImageMetadata() {
  return [32, 192, 512].map((size) => ({
    id: String(size),
    size: { width: size, height: size },
    contentType: 'image/png',
  }));
}

export default async function Icon({ id }: { id: Promise<string> | string }) {
  const size = Number(await id);
  return new ImageResponse(<img src={brandIconDataUri()} width={size} height={size} alt="" />, {
    width: size,
    height: size,
  });
}
