import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { nativeMinTapSize, nativeRadii } from '@postcards/tokens';
import { useTheme } from '../theme';

/**
 * The "⋯" actions button, the same everywhere (2026-12-11: a small "⋯" letter was hard to hit,
 * and a memory could not be deleted): three drawn dots in a full-size round tap area that shows
 * it was pressed.
 */
export function MoreButton({
  label,
  onPress,
  style,
}: {
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? colors.surfaceMuted : 'transparent' },
        style,
      ]}
    >
      <Svg width={20} height={20} viewBox="0 0 24 24" accessible={false}>
        {[5, 12, 19].map((x) => (
          <Circle key={x} cx={x} cy={12} r={2} fill={colors.textMuted} />
        ))}
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: nativeMinTapSize,
    height: nativeMinTapSize,
    borderRadius: nativeRadii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
