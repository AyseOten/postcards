import { Appearance, useColorScheme } from 'react-native';
import type { ThemePreference } from '@postcards/core';
import { themes, type Theme } from '@postcards/tokens';

/**
 * The token theme for the phone's light or dark mode. A choice in Ayarlar ("Açık", "Koyu") is
 * applied to the whole app with Appearance.setColorScheme, so the system's own sheets and the
 * status bar follow it too; "Cihaza göre" hands it back to the device.
 */
export function useTheme(): Theme {
  return themes[useColorScheme() === 'dark' ? 'dark' : 'light'];
}

export function applyThemePreference(preference: ThemePreference) {
  Appearance.setColorScheme(preference === 'system' ? 'unspecified' : preference);
}
