import {
  InputAccessoryView,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { nativeMinTapSize, nativeSpacing, nativeTextStyles, nativeWeight } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';

/** Give a number field `inputAccessoryViewID={KEYBOARD_DONE}` to get the "Bitti" bar. */
export const KEYBOARD_DONE = 'keyboard-done';

/**
 * A "Bitti" bar above the iPhone's number keyboard, which has no return key (2026-12-11: the
 * owner could not close it while adding an expense). Rendered once per screen; nothing on Android,
 * whose keyboard has its own close key.
 */
export function KeyboardDone() {
  const { messages } = useI18n();
  const { colors } = useTheme();
  if (Platform.OS !== 'ios') return null;
  return (
    <InputAccessoryView nativeID={KEYBOARD_DONE}>
      <View
        style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => Keyboard.dismiss()}
          hitSlop={8}
          style={styles.button}
        >
          <Text style={[styles.text, { color: colors.accentText }]}>
            {messages.trips.keyboardDone}
          </Text>
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: nativeSpacing.md,
  },
  button: { minHeight: nativeMinTapSize, justifyContent: 'center' },
  text: { ...nativeTextStyles.labelMd, ...nativeWeight('700') },
});
