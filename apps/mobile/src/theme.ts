import { useColorScheme } from 'react-native';
import { themes, type Theme } from '@postcards/tokens';

/** The token theme for the phone's light or dark mode ("Otomatik"; a fixed choice comes later). */
export function useTheme(): Theme {
  return themes[useColorScheme() === 'dark' ? 'dark' : 'light'];
}
