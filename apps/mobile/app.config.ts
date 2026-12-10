import type { ExpoConfig } from 'expo/config';
import { BRAND } from '../../packages/core/src/brand/index.ts';

/**
 * The app's identity comes from the brand file (CLAUDE.md: never hard-code the name). The
 * bundle id cannot change after the first store upload (Phase 6 spec §10, approved with #174).
 */
const BUNDLE_ID = 'world.postcardsfrom.app';

const config: ExpoConfig = {
  name: BRAND.shortName,
  slug: 'postcards',
  scheme: 'postcards',
  // The web app is apps/web; this one is for phones and tablets only.
  platforms: ['ios', 'android'],
  version: '0.1.0',
  orientation: 'default',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: true,
    deploymentTarget: '16.0',
  },
  android: {
    package: BUNDLE_ID,
  },
  plugins: ['expo-router', 'expo-localization'],
  experiments: { typedRoutes: true },
};

export default config;
