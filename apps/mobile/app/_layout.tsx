import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useMemo } from 'react';
import { I18nProvider, deviceLocale, useI18n } from '../src/i18n';
import { useTheme } from '../src/theme';
import { MenuHost } from '../src/ui/ActionMenu';

function Pages() {
  const { messages } = useI18n();
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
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
        name="trip/[id]"
        // The trip page draws its own back button on the map cover (2026-12-10 design).
        options={{ headerShown: false, title: '', headerBackTitle: messages.trips.back }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const locale = useMemo(deviceLocale, []);
  return (
    // Native gestures (the map's drag and pinch) need this root (react-native-gesture-handler).
    <GestureHandlerRootView style={styles.root}>
      <I18nProvider locale={locale}>
        <StatusBar style="auto" />
        <Pages />
        <MenuHost />
      </I18nProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });

/** A screen that fails to draw shows "Bir şey ters gitti" with "Yeniden dene", not a crash. */
export { CrashScreen as ErrorBoundary } from '../src/CrashScreen';
