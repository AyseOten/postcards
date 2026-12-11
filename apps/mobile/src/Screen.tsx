import type { ComponentRef, ReactNode, Ref } from 'react';
import { StyleSheet } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { nativeSpacing } from '@postcards/tokens';
import type { MapGesture } from './map/WorldMap';
import { useTheme } from './theme';

/**
 * A page body under the native header (which shows its title); the content scrolls and keeps
 * to the window width (no fixed sizes).
 */
export function Screen({
  children,
  ref,
  waitFor,
}: {
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof ScrollView>>;
  /** A gesture inside the page that wins over scrolling (the map's fingers). */
  waitFor?: MapGesture['gesture'];
}) {
  const { colors } = useTheme();
  return (
    <ScrollView
      ref={ref}
      requireToFail={waitFor}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      // Dragging the page down closes the keyboard (2026-12-11).
      keyboardDismissMode="interactive"
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: nativeSpacing.marginMobile, gap: nativeSpacing.sm + nativeSpacing.xs },
});
