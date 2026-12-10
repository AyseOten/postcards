import type { ErrorBoundaryProps } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { getMessages } from '@postcards/i18n';
import { nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { deviceLocale } from './i18n';
import { useTheme } from './theme';
import { Button } from './ui/Button';

/**
 * Shown instead of a screen that failed to draw (2026-12-10: saving trip dates crashed the whole
 * app). Expo Router puts it in place of the route that exported it; "Yeniden dene" draws the route
 * again. It reads the phone's language itself: it may stand outside the language provider.
 */
export function CrashScreen({ retry }: ErrorBoundaryProps) {
  const { colors } = useTheme();
  const t = getMessages(deviceLocale()).crash;
  return (
    <View style={[styles.page, { backgroundColor: colors.background }]} accessibilityRole="alert">
      <Text style={[styles.title, { color: colors.text }]}>{t.title}</Text>
      <Text style={[styles.text, { color: colors.textMuted }]}>{t.text}</Text>
      <Button label={t.retry} kind="primary" onPress={() => void retry()} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: nativeSpacing.md,
    padding: nativeSpacing.xl,
  },
  title: { ...nativeTextStyles.titleMd, textAlign: 'center' },
  text: { ...nativeTextStyles.bodyMd, textAlign: 'center' },
});
