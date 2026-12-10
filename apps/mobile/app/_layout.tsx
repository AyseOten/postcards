import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { I18nProvider, deviceLocale, useI18n } from '../src/i18n';
import { useTheme } from '../src/theme';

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
    </Stack>
  );
}

export default function RootLayout() {
  const locale = useMemo(deviceLocale, []);
  return (
    <I18nProvider locale={locale}>
      <StatusBar style="auto" />
      <Pages />
    </I18nProvider>
  );
}
