import Constants from 'expo-constants';
import { siteUrl } from '@postcards/core';

/** The port `pnpm dev` serves the web app on. */
const WEB_DEV_PORT = 3000;

/**
 * The web's API (rates, weather) for the phone. In development it is the web app running on the
 * same computer as Metro (the host Expo Go loaded the app from), because the public domain is not
 * live yet (2026-12-11: Kısaca showed only "JPY" with no rate). Release builds use the domain.
 */
export function apiUrl(path: string, hostUri = Constants.expoConfig?.hostUri): string {
  const host = __DEV__ ? hostUri?.split(':')[0] : undefined;
  if (!host) return siteUrl(path);
  return `http://${host}:${WEB_DEV_PORT}${path.startsWith('/') ? path : `/${path}`}`;
}
