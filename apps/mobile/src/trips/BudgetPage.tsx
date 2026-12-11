import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { money } from '@postcards/app';
import {
  EXPENSE_CATEGORIES,
  EXPENSES_MAX,
  totalIn,
  type Expense,
  type ExpenseCategory,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeRadii, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useMoney } from '../money';
import { useTheme } from '../theme';
import { showMenu } from '../ui/ActionMenu';
import { Icon, type IconName } from '../ui/Icon';
import { ExpenseForm } from './SpendingCard';

const ICON: Record<ExpenseCategory, IconName> = {
  stay: 'hotel',
  transport: 'train',
  food: 'ramen-dining',
  shopping: 'shopping-bag',
  activity: 'confirmation-number',
  other: 'more-horiz',
};

const shadow = {
  shadowOpacity: 0.05,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 2 },
  elevation: 1,
} as const;

/**
 * Harcamalar on its own page, as in the owner's Stitch design (2026-12-11): the total with
 * "Harcama ekle", the categories as one bar and as pills that filter the list, the quiet
 * "only on this device" note, then the expenses with their icon, category, day and amount.
 */
export function BudgetPage({
  expenses,
  currencies,
  onChange,
  onRemoved,
}: {
  expenses: readonly Expense[];
  currencies: readonly string[];
  onChange: (expenses: Expense[]) => Promise<boolean>;
  onRemoved: (text: string, undo: () => void) => void;
}) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { home, rates } = useMoney();
  const [adding, setAdding] = useState(false);
  const [only, setOnly] = useState<ExpenseCategory>();
  const { total, missing } = totalIn(expenses, home, rates);
  const oneCurrency = new Set(expenses.map((e) => e.currency)).size === 1;
  // Offline with one currency: everything in that currency (2026-12-11: "₺0,00").
  const inOwn = missing.length > 0 && oneCurrency;
  const shownCurrency = inOwn ? (expenses[0]?.currency ?? home) : home;
  const amountOf = (list: readonly Expense[]) =>
    inOwn ? list.reduce((a, e) => a + e.amount, 0) : totalIn(list, home, rates).total;
  const totalLabel = inOwn
    ? money(locale, amountOf(expenses), shownCurrency)
    : missing.length
      ? [
          money(locale, total, home),
          ...missing.map((c) =>
            money(
              locale,
              expenses.filter((e) => e.currency === c).reduce((a, e) => a + e.amount, 0),
              c,
            ),
          ),
        ].join(' + ')
      : money(locale, total, home);
  const byCategory = EXPENSE_CATEGORIES.map((category) => ({
    category,
    amount: amountOf(expenses.filter((e) => e.category === category)),
  })).filter((c) => c.amount > 0);
  const barTotal = byCategory.reduce((a, c) => a + c.amount, 0);
  const color: Record<ExpenseCategory, string> = {
    stay: colors.primary,
    transport: theme.status.visited.mapStroke,
    food: theme.status.wishlist.mapStroke,
    shopping: theme.stamp.lilac.ink,
    activity: `${colors.textMuted}66`,
    other: colors.border,
  };
  const options = useMemo(
    () => [
      ...new Set([...currencies, home, 'EUR', 'USD', ...Object.keys(rates?.perEuro ?? {}).sort()]),
    ],
    [currencies, home, rates],
  );
  const day = (date?: string) =>
    date
      ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
          new Date(`${date}T00:00:00Z`),
        )
      : undefined;
  const shown = [...expenses]
    .filter((e) => !only || e.category === only)
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
  const remove = (expense: Expense, amount: string) =>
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
  const pill = (on: boolean) => [
    styles.pill,
    { backgroundColor: on ? colors.surfaceMuted : colors.background },
  ];

  return (
    <>
      <View
        style={[
          styles.card,
          shadow,
          { backgroundColor: colors.surface, shadowColor: colors.primary },
        ]}
      >
        <View style={styles.head}>
          <View style={styles.grow}>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {format(messages.trips.spendingTotal, { count: expenses.length })}
            </Text>
            <Text style={[styles.total, { color: colors.accentText }]} accessibilityRole="header">
              {totalLabel}
            </Text>
          </View>
          {expenses.length < EXPENSES_MAX ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={messages.trips.addExpense}
              onPress={() => setAdding(true)}
              style={[styles.primary, { backgroundColor: colors.primary }]}
            >
              <Icon name="add" size={16} color={colors.onPrimary} />
              <Text style={[styles.label, { color: colors.onPrimary }]}>
                {messages.trips.addExpense}
              </Text>
            </Pressable>
          ) : null}
        </View>
        {barTotal > 0 ? (
          <View style={[styles.bar, { backgroundColor: colors.background }]} accessible={false}>
            {byCategory.map((c) => (
              <View
                key={c.category}
                style={{
                  width: `${(c.amount / barTotal) * 100}%`,
                  backgroundColor: color[c.category],
                }}
              />
            ))}
          </View>
        ) : null}
        {byCategory.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pills}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: !only }}
              onPress={() => setOnly(undefined)}
              style={pill(!only)}
            >
              <Text style={[styles.small, { color: colors.accentText }]}>{messages.list.all}</Text>
            </Pressable>
            {byCategory.map((c) => (
              <Pressable
                key={c.category}
                accessibilityRole="button"
                accessibilityState={{ selected: only === c.category }}
                onPress={() => setOnly(only === c.category ? undefined : c.category)}
                style={pill(only === c.category)}
              >
                <View style={[styles.dot, { backgroundColor: color[c.category] }]} />
                <Text style={[styles.small, { color: colors.text }]}>
                  {messages.trips.categories[c.category]} {money(locale, c.amount, shownCurrency)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
        <View style={[styles.note, { backgroundColor: colors.background }]}>
          <Icon name="lock" size={15} color={colors.textMuted} />
          <Text style={[styles.small, styles.grow, { color: colors.textMuted }]}>
            {messages.trips.spendingPrivate}
          </Text>
        </View>
      </View>

      {adding ? (
        <View
          style={[
            styles.card,
            shadow,
            { backgroundColor: colors.surface, shadowColor: colors.primary },
          ]}
        >
          <ExpenseForm
            options={options}
            initialCurrency={currencies[0] ?? home}
            onCancel={() => setAdding(false)}
            onAdd={(expense) => onChange([...expenses, expense])}
          />
        </View>
      ) : null}

      {shown.length ? (
        <View
          style={[
            styles.card,
            shadow,
            styles.list,
            { backgroundColor: colors.surface, shadowColor: colors.primary },
          ]}
        >
          {shown.map((expense, i) => {
            const amount = money(locale, expense.amount, expense.currency);
            return (
              <Pressable
                key={expense.id}
                accessibilityRole="button"
                accessibilityLabel={format(messages.trips.actions, { item: amount })}
                onPress={() => remove(expense, amount)}
                style={[
                  styles.row,
                  i < shown.length - 1
                    ? {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.border,
                      }
                    : null,
                ]}
              >
                <View style={[styles.rowIcon, { backgroundColor: colors.background }]}>
                  <Icon name={ICON[expense.category]} size={16} color={colors.accentText} />
                </View>
                <View style={styles.grow}>
                  <Text style={[styles.body, { color: colors.accentText }]} numberOfLines={1}>
                    {expense.note ?? messages.trips.categories[expense.category]}
                  </Text>
                  <Text style={[styles.small, { color: colors.textMuted }]}>
                    {[messages.trips.categories[expense.category], day(expense.date)]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
                <Text style={[styles.label, { color: colors.accentText }]}>{amount}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 16, gap: 12 },
  list: { paddingVertical: 6, gap: 0 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  grow: { flex: 1 },
  total: nativeTextStyles.headlineLg,
  primary: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 14,
  },
  bar: {
    flexDirection: 'row',
    height: 10,
    borderRadius: nativeRadii.full,
    overflow: 'hidden',
    gap: 2,
  },
  pills: { gap: 6 },
  pill: {
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: nativeRadii.full,
    paddingHorizontal: 10,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: nativeTextStyles.bodyMd,
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
});
