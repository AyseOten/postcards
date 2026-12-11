import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

/**
 * A form that slides up from the bottom, as in the owner's Stitch "Harcama ekle" design
 * (2026-12-11): a handle, the title with a round close button, the fields, and one action row.
 * Tapping outside or the close button closes it. Every add form on the phone uses it.
 */
export function Sheet(props: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  actions?: ReactNode;
}) {
  // Nothing is mounted while closed, so a page can keep its sheet in place cheaply.
  return props.visible ? <SheetBody {...props} /> : null;
}

function SheetBody({
  visible,
  title,
  onClose,
  children,
  actions,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** The action row, kept under the fields so the keyboard never hides it. */
  actions?: ReactNode;
}) {
  const { colors } = useTheme();
  const { messages } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.fill}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={messages.map.close}
          onPress={onClose}
          style={[styles.fill, { backgroundColor: `${colors.primary}40` }]}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              shadowColor: colors.primary,
              paddingBottom: Math.max(insets.bottom, nativeSpacing.md) + nativeSpacing.xs,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <View style={styles.head}>
            <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={messages.map.close}
              onPress={onClose}
              hitSlop={8}
              style={[styles.close, { backgroundColor: colors.surfaceMuted }]}
            >
              <Icon name="close" size={18} color={colors.accentText} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.body}
            bounces={false}
          >
            {children}
          </ScrollView>
          {actions}
        </View>
      </KeyboardAvoidingView>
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
  return (
    <View style={styles.actions}>
      <View style={styles.cancel}>
        <Button label={cancelLabel} onPress={onCancel} />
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
  const { colors } = useTheme();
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
                ? { backgroundColor: colors.surface, shadowColor: colors.primary, ...styles.raised }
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
    paddingTop: nativeSpacing.sm + nativeSpacing.xs / 2,
    paddingHorizontal: nativeSpacing.md + nativeSpacing.xs,
    gap: nativeSpacing.md,
    maxHeight: '90%',
    shadowOpacity: 0.12,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: -8 },
    elevation: 12,
  },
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
    height: 40,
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
    height: 32,
    borderRadius: nativeRadii.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  raised: { shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
});
