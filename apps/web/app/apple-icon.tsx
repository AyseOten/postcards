import { ImageResponse } from 'next/og';
import { brandIconDataUri } from '../lib/brand-icon';

/** Home screen icon on iPhone and iPad. iOS rounds the corners itself, so it is square here. */
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    <img src={brandIconDataUri({ rounded: false })} width={180} height={180} alt="" />,
    size,
  );
}
