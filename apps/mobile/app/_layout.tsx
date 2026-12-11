import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useEffect } from 'react';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { nativeFontFamily } from '@postcards/tokens';
import { AppLanguage, useI18n } from '../src/i18n';
import { preferences } from '../src/repositories';
import { applyThemePreference, useTheme } from '../src/theme';
import { MenuHost } from '../src/ui/ActionMenu';

function Pages() {
  const { messages } = useI18n();
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        // The brand font in the header too (2026-12-11).
        headerTitleStyle: { fontFamily: nativeFontFamily['700'] },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background },
        headerBackTitle: messages.settings.back,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="settings" options={{ title: messages.settings.title }} />
      <Stack.Screen
        name="country/[code]"
        options={{ title: '', headerBackTitle: messages.countryPage.back }}
      />
      <Stack.Screen
        name="passport/[code]"
        options={{ title: '', headerBackTitle: messages.stampDetail.back }}
      />
      <Stack.Screen
        name="trip/section/[id]"
        options={{ title: '', headerBackTitle: messages.trips.back }}
      />
      <Stack.Screen
        name="trip/[id]"
        // The trip page draws its own back button on the map cover (2026-12-10 design).
        options={{ headerShown: false, title: '', headerBackTitle: messages.trips.back }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  // The brand font, one file per weight under the names the text styles use (2026-12-11).
  const [fontsReady, fontError] = useFonts({
    [nativeFontFamily['400']]: PlusJakartaSans_400Regular,
    [nativeFontFamily['500']]: PlusJakartaSans_500Medium,
    [nativeFontFamily['600']]: PlusJakartaSans_600SemiBold,
    [nativeFontFamily['700']]: PlusJakartaSans_700Bold,
    [nativeFontFamily['800']]: PlusJakartaSans_800ExtraBold,
  });
  // The theme chosen in Ayarlar, applied before the first screens settle.
  useEffect(() => {
    void preferences.getTheme().then(applyThemePreference);
  }, []);
  // A moment on the splash screen; if a font fails, the app still opens with the system font.
  if (!fontsReady && !fontError) return null;
  return (
    // Native gestures (the map's drag and pinch) need this root (react-native-gesture-handler).
    <GestureHandlerRootView style={styles.root}>
      <AppLanguage>
        <StatusBar style="auto" />
        <Pages />
        <MenuHost />
      </AppLanguage>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });

/** A screen that fails to draw shows "Bir şey ters gitti" with "Yeniden dene", not a crash. */
export { CrashScreen as ErrorBoundary } from '../src/CrashScreen';
