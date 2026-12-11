import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useBusy } from '@postcards/app';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useTheme } from '../theme';
import { Icon, type IconName } from './Icon';

/**
 * The app's buttons (ADR 0029): one navy primary per area, soft secondary, quiet text. When the
 * tap's work returns a promise (a save, a delete), the button is busy until it ends: a spinner,
 * disabled, and a second tap does nothing (2026-12-10, the owner).
 */
export function Button({
  label,
  onPress,
  kind = 'secondary',
  disabled = false,
  accessibilityLabel,
  icon,
}: {
  label: string;
  onPress: () => unknown;
  kind?: 'primary' | 'secondary' | 'text' | 'danger';
  disabled?: boolean;
  accessibilityLabel?: string;
  /** A small icon before the label (the sheets' save button has a check). */
  icon?: IconName;
}) {
  const { colors } = useTheme();
  const { busy, run, isBusy } = useBusy();
  const off = disabled || busy;
  const look = {
    primary: { backgroundColor: colors.primary, color: colors.onPrimary },
    secondary: { backgroundColor: colors.surfaceMuted, color: colors.accentText },
    text: { backgroundColor: 'transparent', color: colors.accentText },
    danger: { backgroundColor: 'transparent', color: colors.dangerText },
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={off}
      onPress={() => {
        if (isBusy()) return;
        // Only work that returns a promise makes the button busy; the rest runs as before.
        const result = onPress();
        if (result instanceof Promise) void run(() => result).catch(() => undefined);
      }}
      style={[
        styles.button,
        { backgroundColor: look.backgroundColor, opacity: disabled ? 0.5 : 1 },
      ]}
    >
      <View style={styles.inner}>
        {busy ? (
          <ActivityIndicator size="small" color={look.color} />
        ) : icon ? (
          <Icon name={icon} size={17} color={look.color} />
        ) : null}
        <Text style={[styles.label, { color: look.color }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: nativeMinTapSize - nativeSpacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: nativeRadii.base,
    paddingHorizontal: nativeSpacing.md - nativeSpacing.xs / 2,
  },
  inner: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.xs },
  label: nativeTextStyles.labelMd,
});
