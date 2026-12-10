import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { nativeMinTapSize, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from './i18n';
import { useTheme } from './theme';

/** The gear in the header: Ayarlar belongs to no tab, as on the web (2026-12-09). */
export function SettingsButton() {
  const { messages } = useI18n();
  const { colors } = useTheme();
  return (
    <Link href="/settings" asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={messages.settings.title}
        hitSlop={8}
        style={styles.button}
      >
        <Text style={[nativeTextStyles.headlineSm, { color: colors.text }]} accessible={false}>
          ⚙︎
        </Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: nativeMinTapSize,
    minHeight: nativeMinTapSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
