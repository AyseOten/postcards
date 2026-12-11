import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { newId } from '@postcards/app';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_NOTE_MAX_LENGTH,
  type Expense,
  type ExpenseCategory,
} from '@postcards/core';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import type { IconName } from '../ui/Icon';
import { KEYBOARD_DONE, KeyboardDone } from '../ui/KeyboardDone';
import { ChoiceGrid, Segmented, Sheet, SheetActions, SheetLabel } from '../ui/Sheet';

/** The category icons, the same as in the expense list. */
export const EXPENSE_ICON: Record<ExpenseCategory, IconName> = {
  stay: 'hotel',
  transport: 'directions-transit',
  food: 'restaurant',
  shopping: 'shopping-bag',
  activity: 'local-activity',
  other: 'more-horiz',
};

/** "¥" for JPY, "₺" for TRY; the code when the phone has no symbol for it. */
function symbolOf(locale: string, currency: string): string {
  try {
    // The phone's Intl has no formatToParts everywhere: format 0 and keep the sign.
    const sign = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    })
      .format(0)
      .replace(/[\d\s.,\u00a0]/g, '');
    return sign || currency;
  } catch {
    return currency;
  }
}

/**
 * "Harcama ekle" as a sheet, 1:1 with the owner's Stitch design (2026-12-11): the amount large
 * with its currency symbol, the currencies as a segmented row, the categories as icon tiles, a
 * description, then Vazgeç and "Harcamayı kaydet". It stays open for the next expense.
 */
export function ExpenseSheet({
  visible,
  currencies,
  initialCurrency,
  onAdd,
  onClose,
}: {
  visible: boolean;
  /** The trip's currencies, home, EUR and USD. */
  currencies: readonly string[];
  initialCurrency: string;
  onAdd: (expense: Expense) => Promise<boolean>;
  onClose: () => void;
}) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const t = messages.trips;
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(initialCurrency);
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [note, setNote] = useState('');
  const value = Number(amount.replace(',', '.'));
  const valid = Number.isFinite(value) && value > 0;
  const submit = async () => {
    if (!valid) return;
    const ok = await onAdd({
      id: newId(),
      amount: value,
      currency,
      category,
      ...(note.trim() ? { note: note.trim() } : {}),
    });
    if (ok) {
      setAmount('');
      setNote('');
    }
  };
  return (
    <Sheet
      visible={visible}
      dirty={Boolean(amount.trim() || note.trim())}
      title={t.addExpense}
      onClose={onClose}
      actions={
        <SheetActions
          cancelLabel={t.cancel}
          onCancel={onClose}
          saveLabel={t.saveExpense}
          onSave={() => submit()}
          disabled={!valid}
        />
      }
    >
      <View style={styles.group}>
        <SheetLabel>{t.amountAndCurrency}</SheetLabel>
        <View style={[styles.amount, { backgroundColor: colors.background }]}>
          <Text style={[styles.big, { color: colors.accentText }]}>
            {symbolOf(locale, currency)}
          </Text>
          <TextInput
            value={amount}
            onChangeText={setAmount}
            placeholder="0"
            placeholderTextColor={colors.textPlaceholder}
            accessibilityLabel={t.amount}
            keyboardType="decimal-pad"
            inputAccessoryViewID={KEYBOARD_DONE}
            style={[styles.big, styles.grow, { color: colors.accentText }]}
          />
          <KeyboardDone />
        </View>
        <Segmented
          label={t.currency}
          options={currencies}
          value={currency}
          onChange={setCurrency}
        />
      </View>
      <View style={styles.group}>
        <SheetLabel>{t.category}</SheetLabel>
        <ChoiceGrid
          label={t.category}
          options={EXPENSE_CATEGORIES}
          value={category}
          onChange={setCategory}
          labelOf={(c) => t.categories[c]}
          iconOf={(c) => EXPENSE_ICON[c]}
        />
      </View>
      <View style={styles.group}>
        <SheetLabel>{t.description}</SheetLabel>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder={t.notePlaceholder}
          placeholderTextColor={colors.textPlaceholder}
          accessibilityLabel={t.note}
          maxLength={EXPENSE_NOTE_MAX_LENGTH}
          returnKeyType="done"
          style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  group: { gap: nativeSpacing.sm },
  amount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    borderRadius: nativeRadii.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  big: { ...nativeTextStyles.headlineLg, fontVariant: ['tabular-nums'] },
  grow: { flex: 1, padding: 0 },
  input: {
    ...nativeTextStyles.bodyMd,
    minHeight: nativeMinTapSize,
    borderRadius: nativeRadii.md,
    paddingHorizontal: 14,
  },
});
