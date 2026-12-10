import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { nativeSpacing } from '@postcards/tokens';
import { useTheme } from './theme';

/**
 * A page body under the native header (which shows its title); the content scrolls and keeps
 * to the window width (no fixed sizes).
 */
export function Screen({ children }: { children?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: nativeSpacing.marginMobile, gap: nativeSpacing.md },
});
