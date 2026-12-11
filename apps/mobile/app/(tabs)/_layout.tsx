import { Tabs } from 'expo-router';
import { BRAND } from '@postcards/core';
import { nativeFontFamily, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../../src/i18n';
import { SettingsButton } from '../../src/SettingsButton';
import { TabIcon } from '../../src/TabIcon';
import { TAB_ROUTES } from '../../src/tabs';
import { useTheme } from '../../src/theme';

export default function TabsLayout() {
  const { messages } = useI18n();
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        // The brand font in the header too (2026-12-11).
        headerTitleStyle: { fontFamily: nativeFontFamily['700'] },
        headerTintColor: colors.text,
        headerRight: () => <SettingsButton />,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.accentText,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: nativeTextStyles.labelMd,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {TAB_ROUTES.map(({ name, tab }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: messages.nav[tab],
            // The Harita tab is the home screen: its header shows the app's name (Stitch design).
            headerTitle: name === 'index' ? BRAND.name : messages.nav[tab],
            // React Navigation's default label adds English words ("tab, 2 of 5"); the state is
            // already announced, so the name alone is right in every language.
            tabBarAccessibilityLabel: messages.nav[tab],
            tabBarIcon: ({ color, size }) => <TabIcon tab={tab} color={color} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}

/** A screen that fails to draw shows "Bir şey ters gitti" with "Yeniden dene", not a crash. */
export { CrashScreen as ErrorBoundary } from '../../src/CrashScreen';
