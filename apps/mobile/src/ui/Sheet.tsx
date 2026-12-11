import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import {
  nativeMinTapSize,
  nativeRadii,
  nativeSpacing,
  nativeTextStyles,
  themes,
} from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

/** How far down (points) or how fast a drag must go to close the sheet. */
const DRAG_CLOSE = 110;
const FLING_CLOSE = 900;
const SLIDE_MS = 220;

/** Lets "Vazgeç" inside a sheet slide it away before the page closes it. */
const SheetClose = createContext<(then: () => void) => void>((then) => then());

/**
 * A form that slides up from the bottom, as in the owner's Stitch "Harcama ekle" design
 * (2026-12-11): a handle, the title with a round close button, the fields, and one action row.
 * It closes with ✕, Android's back button, a tap outside or a drag down on its top, and slides
 * away when it closes (2026-12-11 review). With `dirty` (something typed), a tap outside or a
 * drag does not close it, so nothing is lost by accident; ✕ and Vazgeç still do (iOS's pattern,
 * no question asked). Every form on the phone uses it.
 */
export function Sheet(props: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  actions?: ReactNode;
  dirty?: boolean;
}) {
  // Mounted while open and while it slides away; nothing at all once closed.
  const [mounted, setMounted] = useState(props.visible);
  useEffect(() => {
    if (props.visible) setMounted(true);
  }, [props.visible]);
  const hidden = useCallback(() => setMounted(false), []);
  return mounted ? <SheetBody {...props} onHidden={hidden} /> : null;
}

function SheetBody({
  visible,
  title,
  onClose,
  children,
  actions,
  dirty = false,
  onHidden,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** The action row, kept under the fields so the keyboard never hides it. */
  actions?: ReactNode;
  dirty?: boolean;
  onHidden: () => void;
}) {
  const { colors } = useTheme();
  const { messages } = useI18n();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const offset = useSharedValue(height);
  const shade = useSharedValue(0);
  /** Slides the sheet away, then runs `then` (the page closes it). */
  const slideOut = (then: () => void) => {
    shade.value = withTiming(0, { duration: SLIDE_MS });
    offset.value = withTiming(height, { duration: SLIDE_MS }, () => scheduleOnRN(then));
  };
  useEffect(() => {
    if (visible) {
      offset.value = withTiming(0, { duration: SLIDE_MS });
      shade.value = withTiming(1, { duration: SLIDE_MS });
    } else {
      shade.value = withTiming(0, { duration: SLIDE_MS });
      offset.value = withTiming(height, { duration: SLIDE_MS }, () => scheduleOnRN(onHidden));
    }
  }, [visible, height, offset, shade, onHidden]);
  /** Outside tap and drag: only when nothing would be lost. */
  const close = () => slideOut(onClose);
  const dismiss = () => {
    if (!dirty) close();
  };
  const drag = usePanGesture({
    testID: 'sheet-drag',
    onUpdate: (event) => {
      'worklet';
      // Down only; a pull up stays put.
      offset.value = Math.max(0, event.translationY);
    },
    onDeactivate: (event) => {
      'worklet';
      const far = event.translationY > DRAG_CLOSE || event.velocityY > FLING_CLOSE;
      if (far && !dirty) scheduleOnRN(close);
      else offset.value = withSpring(0, { damping: 20, stiffness: 220 });
    },
  });
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  const shadeStyle = useAnimatedStyle(() => ({ opacity: shade.value }));
  return (
    <Modal
      visible
      transparent
      animationType="none"
      onRequestClose={close}
      // Android 15+ draws edge to edge: the sheet reaches under the system bars and keeps
      // its buttons above them with the safe-area inset below.
      statusBarTranslucent
      navigationBarTranslucent
    >
      <GestureHandlerRootView style={styles.fill}>
        <KeyboardAvoidingView behavior="padding" style={styles.fill}>
          <Animated.View style={[StyleSheet.absoluteFill, shadeStyle]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={messages.map.close}
              onPress={dismiss}
              style={[styles.fill, { backgroundColor: `${colors.scrim}73` }]}
            />
          </Animated.View>
          <View style={styles.fill} pointerEvents="none" />
          <Animated.View
            accessibilityViewIsModal
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surface,
                shadowColor: colors.scrim,
                paddingBottom: Math.max(insets.bottom, nativeSpacing.md) + nativeSpacing.xs,
              },
              sheetStyle,
            ]}
          >
            <GestureDetector gesture={drag}>
              <View style={styles.top}>
                <View style={[styles.handle, { backgroundColor: colors.border }]} />
                <View style={styles.head}>
                  <Text
                    style={[styles.title, { color: colors.accentText }]}
                    accessibilityRole="header"
                  >
                    {title}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={messages.map.close}
                    onPress={close}
                    hitSlop={8}
                    style={[styles.close, { backgroundColor: colors.surfaceMuted }]}
                  >
                    <Icon name="close" size={18} color={colors.accentText} />
                  </Pressable>
                </View>
              </View>
            </GestureDetector>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.body}
              bounces={false}
            >
              <SheetClose.Provider value={slideOut}>{children}</SheetClose.Provider>
            </ScrollView>
            <SheetClose.Provider value={slideOut}>{actions}</SheetClose.Provider>
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

/** A small label over a field in a sheet ("Tutar ve para birimi", "Kategori"). */
export function SheetLabel({ children }: { children: string }) {
  const { colors } = useTheme();
  return <Text style={[styles.label, { color: colors.textMuted }]}>{children}</Text>;
}

/** "Vazgeç" (tonal, narrower) and the save button (navy, with a check), as in the design. */
export function SheetActions({
  cancelLabel,
  onCancel,
  saveLabel,
  onSave,
  disabled = false,
}: {
  cancelLabel: string;
  onCancel: () => void;
  saveLabel: string;
  onSave: () => unknown;
  disabled?: boolean;
}) {
  const slideOut = useContext(SheetClose);
  return (
    <View style={styles.actions}>
      <View style={styles.cancel}>
        <Button label={cancelLabel} onPress={() => slideOut(onCancel)} />
      </View>
      <View style={styles.save}>
        <Button
          label={saveLabel}
          kind="primary"
          icon="check"
          disabled={disabled}
          onPress={onSave}
        />
      </View>
    </View>
  );
}

/**
 * Icon tiles to pick one option (a category, how you travelled), in place of round chips
 * (owner, 2026-12-11). The chosen tile is navy.
 */
export function ChoiceGrid<T extends string>({
  label,
  options,
  value,
  onChange,
  labelOf,
  iconOf,
  columns = 3,
}: {
  label: string;
  options: readonly T[];
  value: T | undefined;
  onChange: (value: T) => void;
  labelOf: (value: T) => string;
  iconOf: (value: T) => IconName;
  columns?: number;
}) {
  const { colors } = useTheme();
  const gap = nativeSpacing.sm;
  return (
    <View style={styles.grid} accessibilityLabel={label}>
      {options.map((option) => {
        const on = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={labelOf(option)}
            onPress={() => onChange(option)}
            style={[
              styles.tile,
              {
                width: `${100 / columns}%`,
                paddingHorizontal: gap / 2,
                marginBottom: gap,
              },
            ]}
          >
            <View
              style={[
                styles.tileInner,
                { backgroundColor: on ? colors.primary : colors.background },
              ]}
            >
              <Icon name={iconOf(option)} size={16} color={on ? colors.onPrimary : colors.text} />
              <Text
                numberOfLines={1}
                style={[styles.tileText, { color: on ? colors.onPrimary : colors.text }]}
              >
                {labelOf(option)}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A segmented row (currencies): the chosen one is a white raised cell on a light track. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  const { colors } = theme;
  // In the dark the white-ish chosen cell is the muted surface, or it hides on the track.
  const chosen = theme === themes.dark ? colors.surfaceMuted : colors.surface;
  return (
    <View
      style={[styles.segments, { backgroundColor: colors.background }]}
      accessibilityLabel={label}
    >
      {options.map((option) => {
        const on = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(option)}
            style={[
              styles.segment,
              on
                ? { backgroundColor: chosen, shadowColor: colors.primary, ...styles.raised }
                : null,
            ]}
          >
            <Text style={[styles.tileText, { color: on ? colors.accentText : colors.textMuted }]}>
              {option}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const CARD_RADIUS = nativeRadii.lg + nativeSpacing.xs;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  sheet: {
    borderTopLeftRadius: CARD_RADIUS,
    borderTopRightRadius: CARD_RADIUS,
    paddingHorizontal: nativeSpacing.md + nativeSpacing.xs,
    gap: nativeSpacing.md,
    maxHeight: '90%',
    shadowOpacity: 0.12,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: -8 },
    elevation: 12,
  },
  top: { gap: nativeSpacing.md, paddingTop: nativeSpacing.sm + nativeSpacing.xs / 2 },
  handle: {
    width: 36,
    height: 4,
    borderRadius: nativeRadii.full,
    alignSelf: 'center',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: nativeSpacing.sm,
  },
  title: nativeTextStyles.headlineSm,
  close: {
    width: 32,
    height: 32,
    borderRadius: nativeRadii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { gap: nativeSpacing.md },
  label: nativeTextStyles.labelSm,
  actions: { flexDirection: 'row', gap: nativeSpacing.sm + nativeSpacing.xs / 2, paddingTop: 4 },
  cancel: { flex: 1 },
  save: { flex: 1.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -nativeSpacing.sm / 2 },
  tile: {},
  tileInner: {
    // 44: the smallest comfortable touch on both platforms (2026-12-11 review).
    height: nativeMinTapSize,
    borderRadius: nativeRadii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: nativeSpacing.sm,
  },
  tileText: nativeTextStyles.labelMd,
  segments: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    padding: 4,
    borderRadius: nativeRadii.md,
  },
  segment: {
    flexGrow: 1,
    flexBasis: '22%',
    height: nativeMinTapSize - nativeSpacing.xs,
    borderRadius: nativeRadii.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  raised: { shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
});
