import { Pressable, StyleSheet, Text } from 'react-native';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useTheme } from '../theme';

/** The app's buttons (ADR 0029): one navy primary per area, soft secondary, quiet text. */
export function Button({
  label,
  onPress,
  kind = 'secondary',
  disabled = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'text' | 'danger';
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const look = {
    primary: { backgroundColor: colors.primary, color: colors.onPrimary },
    secondary: { backgroundColor: colors.surfaceMuted, color: colors.accentText },
    text: { backgroundColor: 'transparent', color: colors.accentText },
    danger: { backgroundColor: 'transparent', color: colors.dangerText },
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        { backgroundColor: look.backgroundColor, opacity: disabled ? 0.5 : 1 },
      ]}
    >
      <Text style={[styles.label, { color: look.color }]}>{label}</Text>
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
  label: nativeTextStyles.labelMd,
});
