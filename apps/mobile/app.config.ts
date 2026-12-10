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
  plugins: [
    'expo-router',
    'expo-localization',
    // Why the app asks for the camera and photos (App Store 5.1.1): trip documents only, kept on
    // the phone (Phase 3.5 spec §5.4).
    [
      'expo-image-picker',
      {
        cameraPermission: `${BRAND.name} uses the camera to save tickets and QR codes to your trip. They stay on this phone.`,
        photosPermission: `${BRAND.name} opens your photos so you can add a ticket or QR screenshot to your trip. It stays on this phone.`,
        microphonePermission: false,
      },
    ],
    // "Takvime ekle" opens the phone's own new-event screen; older iOS asks for calendar access
    // first, so the reason is written here. The app never reads the calendar.
    [
      'expo-calendar',
      {
        calendarPermission: `${BRAND.name} adds your trip and its flights to your calendar when you ask. It never reads your calendar.`,
        writeOnlyCalendarPermission: `${BRAND.name} adds your trip and its flights to your calendar when you ask.`,
        writeOnlyAccess: true,
        remindersPermission: false,
      },
    ],
  ],
  experiments: { typedRoutes: true },
};

export default config;
