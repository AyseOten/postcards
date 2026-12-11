import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { money, newId } from '@postcards/app';
import {
  convert,
  EXPENSE_CATEGORIES,
  EXPENSE_NOTE_MAX_LENGTH,
  EXPENSES_MAX,
  totalIn,
  type Expense,
  type ExpenseCategory,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useMoney } from '../money';
import { useTheme } from '../theme';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { KEYBOARD_DONE, KeyboardDone } from '../ui/KeyboardDone';
import { showMenu } from '../ui/ActionMenu';

/**
 * "Harcamalar" on the phone (Phase 3 spec §5.6, the owner's Stitch design): the total in the
 * home currency in the header, the split by category, each expense with its converted amount,
 * and the rates' date. Private: on this device only, never shared.
 */
export function SpendingCard({
  expenses,
  currencies,
  onChange,
  onRemoved,
}: {
  expenses: readonly Expense[];
  /** The trip countries' currencies, offered first. */
  currencies: readonly string[];
  onChange: (expenses: Expense[]) => Promise<boolean>;
  onRemoved: (text: string, undo: () => void) => void;
}) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { home, rates } = useMoney();
  const [adding, setAdding] = useState(false);
  const { total, missing } = totalIn(expenses, home, rates);
  const byCategory = EXPENSE_CATEGORIES.map((category) => ({
    category,
    total: totalIn(
      expenses.filter((e) => e.category === category),
      home,
      rates,
    ).total,
  })).filter((c) => c.total > 0);
  const sum = byCategory.reduce((all, c) => all + c.total, 0);
  // Currencies without a rate are added up in their own currency, never shown as ₺0.
  const unconverted = missing.map((currency) => ({
    currency,
    amount: expenses.filter((e) => e.currency === currency).reduce((all, e) => all + e.amount, 0),
  }));
  const totalLabel = [
    ...(total > 0 || unconverted.length === 0 ? [money(locale, total, home)] : []),
    ...unconverted.map((u) => money(locale, u.amount, u.currency)),
  ].join(' + ');
  const options = useMemo(
    () => [
      ...new Set([...currencies, home, 'EUR', 'USD', ...Object.keys(rates?.perEuro ?? {}).sort()]),
    ],
    [currencies, home, rates],
  );
  const dateLabel = rates
    ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
        new Date(`${rates.date}T00:00:00Z`),
      )
    : undefined;
  // Category colours: the status and stamp inks, so they meet the contrast rules (ADR 0029).
  const tint: Record<ExpenseCategory, string> = {
    stay: theme.status.lived.mapFill,
    transport: theme.status.visited.mapFill,
    food: theme.status.wishlist.mapFill,
    shopping: theme.stamp.lilac.ink,
    activity: theme.stamp.honey.ink,
    other: colors.textMuted,
  };

  const menu = (expense: Expense, amount: string) =>
    showMenu(amount, undefined, [
      {
        text: messages.trips.remove,
        style: 'destructive',
        onPress: () => {
          const before = [...expenses];
          void onChange(expenses.filter((e) => e.id !== expense.id)).then((ok) => {
            if (ok) onRemoved(messages.trips.removedExpense, () => void onChange(before));
          });
        },
      },
      { text: messages.trips.cancel, style: 'cancel' },
    ]);

  return (
    <Card
      icon="payments"
      title={messages.trips.spending}
      collapsible
      summary={
        expenses.length ? `${messages.trips.total}: ${totalLabel}` : messages.trips.noExpenses
      }
    >
      {byCategory.length && sum > 0 ? (
        <>
          <View style={[styles.split, { backgroundColor: colors.surfaceMuted }]} accessible={false}>
            {byCategory.map((c) => (
              <View
                key={c.category}
                style={{ flex: c.total / sum, backgroundColor: tint[c.category] }}
              />
            ))}
          </View>
          <View style={styles.legend}>
            {byCategory.map((c) => (
              <View key={c.category} style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: tint[c.category] }]} />
                <Text style={[styles.small, { color: colors.textMuted }]}>
                  {messages.trips.categories[c.category]} {money(locale, c.total, home)}
                </Text>
              </View>
            ))}
          </View>
        </>
      ) : null}
      {expenses.map((expense) => {
        const amount = money(locale, expense.amount, expense.currency);
        const converted =
          expense.currency !== home && rates
            ? convert(expense.amount, expense.currency, home, rates)
            : undefined;
        return (
          <View key={expense.id} style={[styles.row, { borderColor: colors.border }]}>
            <View style={styles.text}>
              <Text style={[styles.body, { color: colors.text }]}>
                {expense.note ?? messages.trips.categories[expense.category]}
              </Text>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {[
                  expense.note ? messages.trips.categories[expense.category] : undefined,
                  converted !== undefined ? `≈ ${money(locale, converted, home)}` : undefined,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={format(messages.trips.actions, { item: amount })}
              onPress={() => menu(expense, amount)}
            >
              <Text style={[styles.label, { color: colors.accentText }]}>{amount}</Text>
            </Pressable>
          </View>
        );
      })}
      {adding ? (
        <ExpenseForm
          options={options}
          initialCurrency={currencies[0] ?? home}
          onCancel={() => setAdding(false)}
          onAdd={(expense) => onChange([...expenses, expense])}
        />
      ) : expenses.length < EXPENSES_MAX ? (
        <View style={styles.actions}>
          <Button label={`+ ${messages.trips.addExpense}`} onPress={() => setAdding(true)} />
        </View>
      ) : null}
      <Text style={[styles.small, { color: colors.textMuted }]}>
        {[
          messages.trips.spendingPrivate,
          expenses.length
            ? dateLabel
              ? format(messages.trips.rateDate, { date: dateLabel })
              : messages.trips.ratesMissing
            : undefined,
          missing.length
            ? format(messages.trips.notConverted, { codes: missing.join(', ') })
            : undefined,
        ]
          .filter(Boolean)
          .join(' ')}
      </Text>
    </Card>
  );
}

/** Amount, currency, category and an optional note; stays open for the next one. */
export function ExpenseForm({
  options,
  initialCurrency,
  onAdd,
  onCancel,
}: {
  options: readonly string[];
  initialCurrency: string;
  onAdd: (expense: Expense) => Promise<boolean>;
  onCancel: () => void;
}) {
  const { messages } = useI18n();
  const { colors } = useTheme();
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(initialCurrency);
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [note, setNote] = useState('');
  const value = Number(amount.replace(',', '.'));
  const valid = Number.isFinite(value) && value > 0;
  const input = [styles.input, { backgroundColor: colors.background, color: colors.text }];
  const chip = (on: boolean) => [
    styles.chip,
    { backgroundColor: on ? colors.primary : colors.background },
  ];
  const chipText = (on: boolean) => [styles.small, { color: on ? colors.onPrimary : colors.text }];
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
    <View style={styles.form} accessibilityLabel={messages.trips.addExpense}>
      <TextInput
        value={amount}
        onChangeText={setAmount}
        placeholder="0"
        placeholderTextColor={colors.textPlaceholder}
        accessibilityLabel={messages.trips.amount}
        keyboardType="decimal-pad"
        inputAccessoryViewID={KEYBOARD_DONE}
        style={input}
      />
      <KeyboardDone />
      <Text style={[styles.label, { color: colors.text }]}>{messages.trips.currency}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {options.map((code) => (
          <Pressable
            key={code}
            accessibilityRole="button"
            accessibilityState={{ selected: code === currency }}
            onPress={() => setCurrency(code)}
            style={chip(code === currency)}
          >
            <Text style={chipText(code === currency)}>{code}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={[styles.chips, styles.wrap]}>
        {EXPENSE_CATEGORIES.map((c) => (
          <Pressable
            key={c}
            accessibilityRole="button"
            accessibilityState={{ selected: c === category }}
            onPress={() => setCategory(c)}
            style={chip(c === category)}
          >
            <Text style={chipText(c === category)}>{messages.trips.categories[c]}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder={messages.trips.notePlaceholder}
        placeholderTextColor={colors.textPlaceholder}
        accessibilityLabel={messages.trips.note}
        maxLength={EXPENSE_NOTE_MAX_LENGTH}
        style={input}
      />
      <View style={styles.buttons}>
        <Button label={messages.trips.cancel} onPress={onCancel} />
        <Button
          label={messages.trips.save}
          kind="primary"
          disabled={!valid}
          onPress={() => submit()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  split: {
    height: nativeSpacing.xs * 1.5,
    borderRadius: nativeRadii.full,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.xs },
  dot: { width: nativeSpacing.sm, height: nativeSpacing.sm, borderRadius: nativeRadii.full },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    paddingVertical: nativeSpacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  text: { flex: 1, gap: nativeSpacing.xs / 2 },
  actions: { flexDirection: 'row' },
  form: { gap: nativeSpacing.sm },
  input: {
    ...nativeTextStyles.bodyMd,
    minHeight: nativeMinTapSize,
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  chips: { flexDirection: 'row', gap: nativeSpacing.xs + nativeSpacing.xs / 2 },
  wrap: { flexWrap: 'wrap' },
  chip: {
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    justifyContent: 'center',
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
  },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpacing.sm },
  label: nativeTextStyles.labelMd,
  body: nativeTextStyles.bodyMd,
  small: nativeTextStyles.labelSm,
});
