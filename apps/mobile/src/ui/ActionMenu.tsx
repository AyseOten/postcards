import { useEffect, useState } from 'react';
import {
  ActionSheetIOS,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type AlertButton,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useTheme } from '../theme';

interface Menu {
  title: string;
  message?: string;
  items: readonly AlertButton[];
}

let show: ((menu: Menu) => void) | undefined;

/**
 * A menu of actions (2026-12-10): the "⋯" menus and the suggestion dialog. It takes the same
 * arguments as `Alert.alert`, but Android's alert shows at most three buttons and dropped the
 * rest (Düzenle, Yukarı, Aşağı, Kaldır…). On iOS it is the system's action sheet, as in every
 * iPhone app; on Android it is our own sheet from the bottom (`MenuHost`). The cancel item comes
 * last, and a destructive item is shown in red.
 */
export function showMenu(
  title: string,
  message: string | undefined,
  items: readonly AlertButton[],
) {
  if (Platform.OS === 'ios') {
    const ordered = [
      ...items.filter((i) => i.style !== 'cancel'),
      ...items.filter((i) => i.style === 'cancel'),
    ];
    const cancel = ordered.findIndex((i) => i.style === 'cancel');
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title,
        ...(message ? { message } : {}),
        options: ordered.map((i) => i.text ?? ''),
        ...(cancel >= 0 ? { cancelButtonIndex: cancel } : {}),
        destructiveButtonIndex: ordered.flatMap((i, n) => (i.style === 'destructive' ? [n] : [])),
      },
      (index) => ordered[index]?.onPress?.(),
    );
    return;
  }
  show?.({ title, ...(message ? { message } : {}), items });
}

/** The Android sheet; mounted once at the app's root. */
export function MenuHost() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [menu, setMenu] = useState<Menu>();
  useEffect(() => {
    show = setMenu;
    return () => {
      show = undefined;
    };
  }, []);
  const close = () => setMenu(undefined);
  const items = menu
    ? [
        ...menu.items.filter((i) => i.style !== 'cancel'),
        ...menu.items.filter((i) => i.style === 'cancel'),
      ]
    : [];

  return (
    <Modal visible={Boolean(menu)} transparent animationType="slide" onRequestClose={close}>
      {/* The page dims in the primary color, as behind the web's dialogs. */}
      <Pressable
        style={styles.backdrop}
        onPress={close}
        accessibilityLabel={items.find((i) => i.style === 'cancel')?.text}
      >
        <View style={[styles.dim, { backgroundColor: colors.primary }]} />
      </Pressable>
      <View
        style={[
          styles.sheet,
          { backgroundColor: colors.surface, paddingBottom: insets.bottom + nativeSpacing.sm },
        ]}
        accessibilityViewIsModal
      >
        <View style={[styles.handle, { backgroundColor: colors.border }]} />
        {menu ? (
          <View style={styles.head}>
            <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
              {menu.title}
            </Text>
            {menu.message ? (
              <Text style={[styles.message, { color: colors.textMuted }]}>{menu.message}</Text>
            ) : null}
          </View>
        ) : null}
        {items.map((item, n) => (
          <Pressable
            key={`${item.text}-${n}`}
            accessibilityRole="button"
            onPress={() => {
              close();
              item.onPress?.();
            }}
            style={({ pressed }) => [
              styles.item,
              pressed ? { backgroundColor: colors.surfaceMuted } : null,
              item.style === 'cancel' ? [styles.cancel, { borderTopColor: colors.border }] : null,
            ]}
          >
            <Text
              style={[
                styles.itemText,
                {
                  color:
                    item.style === 'destructive'
                      ? colors.dangerText
                      : item.style === 'cancel'
                        ? colors.textMuted
                        : colors.text,
                },
              ]}
            >
              {item.text}
            </Text>
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1 },
  dim: { flex: 1, opacity: 0.35 },
  sheet: {
    borderTopStartRadius: nativeRadii.xl,
    borderTopEndRadius: nativeRadii.xl,
    paddingTop: nativeSpacing.sm,
  },
  handle: {
    alignSelf: 'center',
    width: nativeSpacing.xl,
    height: nativeSpacing.xs,
    borderRadius: nativeRadii.full,
    marginBottom: nativeSpacing.sm,
  },
  head: {
    paddingHorizontal: nativeSpacing.md,
    paddingBottom: nativeSpacing.sm,
    gap: nativeSpacing.xs,
  },
  title: nativeTextStyles.titleMd,
  message: nativeTextStyles.bodyMd,
  item: {
    minHeight: nativeMinTapSize,
    justifyContent: 'center',
    paddingHorizontal: nativeSpacing.md,
  },
  cancel: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: nativeSpacing.xs },
  itemText: nativeTextStyles.bodyLg,
});
