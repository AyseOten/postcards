import type { ComponentRef, ReactNode, Ref } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { nativeSpacing } from '@postcards/tokens';
import { useTheme } from './theme';

/**
 * A page body under the native header (which shows its title); the content scrolls and keeps
 * to the window width (no fixed sizes).
 */
export function Screen({
  children,
  ref,
}: {
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof ScrollView>>;
}) {
  const { colors } = useTheme();
  return (
    <ScrollView
      ref={ref}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: nativeSpacing.marginMobile, gap: nativeSpacing.sm + nativeSpacing.xs },
});
