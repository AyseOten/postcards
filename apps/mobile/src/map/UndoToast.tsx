import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';

/** How long "Geri al" stays (ADR 0009: one tap to mark, five seconds to undo). */
export const UNDO_MS = 5000;

/** The undo bar after a mark or a removal; announced to screen readers as it appears. */
export function UndoToast({
  message,
  onUndo,
  onDone,
}: {
  message: string;
  onUndo: () => void;
  onDone: () => void;
}) {
  const { messages } = useI18n();
  const { colors } = useTheme();
  useEffect(() => {
    const timer = setTimeout(onDone, UNDO_MS);
    return () => clearTimeout(timer);
  }, [message, onDone]);
  return (
    <View
      style={[styles.toast, { backgroundColor: colors.primary }]}
      accessibilityLiveRegion="polite"
    >
      <Text style={[styles.text, { color: colors.onPrimary }]} accessibilityRole="alert">
        {message}
      </Text>
      <Pressable accessibilityRole="button" onPress={onUndo} style={styles.button} hitSlop={6}>
        <Text style={[styles.action, { color: colors.onPrimary }]}>{messages.map.undo}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: nativeSpacing.sm,
    borderRadius: nativeRadii.md,
    paddingStart: nativeSpacing.md,
    paddingEnd: nativeSpacing.xs,
  },
  text: { ...nativeTextStyles.bodyMd, flexShrink: 1 },
  button: {
    minHeight: nativeMinTapSize,
    paddingHorizontal: nativeSpacing.md,
    justifyContent: 'center',
  },
  action: { ...nativeTextStyles.labelMd, textDecorationLine: 'underline' },
});
