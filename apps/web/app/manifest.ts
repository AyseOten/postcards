import type { MetadataRoute } from 'next';
import { BRAND } from '@postcards/core';
import { getMessages } from '@postcards/i18n';
import { themes } from '@postcards/tokens';

/**
 * "Add to Home Screen": the web app opens full screen with its own icon, so people who try it
 * without the store app get an app-like start (ADR 0010: the web is the door).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND.name,
    short_name: BRAND.shortName,
    description: getMessages('tr').app.tagline,
    start_url: '/',
    display: 'standalone',
    background_color: themes.light.colors.background,
    theme_color: themes.light.colors.background,
    icons: [
      { src: '/icon/192', sizes: '192x192', type: 'image/png' },
      { src: '/icon/512', sizes: '512x512', type: 'image/png' },
      { src: '/icon/512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
