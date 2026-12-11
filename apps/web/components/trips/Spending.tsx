'use client';

import { useId, useMemo, useState, type FormEvent } from 'react';
import {
  convert,
  EXPENSE_CATEGORIES,
  EXPENSE_NOTE_MAX_LENGTH,
  totalIn,
  type Expense,
  type ExpenseCategory,
} from '@postcards/core';
import type { PreferencesRepository, RatesRepository } from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { newId } from '@postcards/app';
import { useLocale, useMessages } from '../I18nProvider';
import { money, useMoney } from '../useMoney';
import { RowMenu } from './RowMenu';
import { CardTitle } from './CardTitle';
import styles from './Trips.module.css';
import { BusyForm } from '../BusyForm';

/**
 * A trip's spending (Phase 3 spec §5.6): expenses in any currency, the total and the split by
 * category in the home currency, with the date of the rates used. Private: never shared.
 */
export function Spending({
  expenses,
  currencies,
  onChange,
  onRemoved,
  prefs,
  ratesRepo,
}: {
  expenses: readonly Expense[];
  /** The trip countries' currencies, offered first. */
  currencies: readonly string[];
  onChange: (expenses: Expense[]) => Promise<boolean>;
  onRemoved: (expense: Expense, before: Expense[]) => void;
  prefs?: PreferencesRepository;
  ratesRepo?: RatesRepository;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const { home, rates } = useMoney(prefs, ratesRepo);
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
  const dateLabel = rates
    ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
        new Date(`${rates.date}T00:00:00Z`),
      )
    : undefined;

  const options = useMemo(
    () => [
      ...new Set([...currencies, home, 'EUR', 'USD', ...Object.keys(rates?.perEuro ?? {}).sort()]),
    ],
    [currencies, home, rates],
  );

  const sum = byCategory.reduce((all, c) => all + c.total, 0);
  /**
   * Currencies without a rate (the ECB does not publish every one, e.g. MVR) are added up in
   * their own currency and shown beside the total, never as ₺0 (2026-12-08 feedback).
   */
  const unconverted = missing.map((currency) => ({
    currency,
    amount: expenses.filter((e) => e.currency === currency).reduce((all, e) => all + e.amount, 0),
  }));
  const totalLabel = [
    ...(total > 0 || unconverted.length === 0 ? [money(locale, total, home)] : []),
    ...unconverted.map((u) => money(locale, u.amount, u.currency)),
  ].join(' + ');

  return (
    <section className={styles.card2} aria-labelledby="trip-spending">
      <div className={styles.sectionHead}>
        <CardTitle icon="payments">
          <h2 id="trip-spending" className={styles.sectionTitle}>
            {messages.trips.spending}
          </h2>
        </CardTitle>
        {expenses.length > 0 && (
          <p className={styles.spendTotal}>
            <span className={styles.visuallyHidden}>{messages.trips.total}: </span>
            {totalLabel}
          </p>
        )}
      </div>

      {byCategory.length > 0 && sum > 0 && (
        <div className={styles.split}>
          {/* Decorative: the legend below says the same in words and numbers. */}
          <div className={styles.splitBar} aria-hidden="true">
            {byCategory.map((c) => (
              <span
                key={c.category}
                data-category={c.category}
                style={{ inlineSize: `${(c.total / sum) * 100}%` }}
              />
            ))}
          </div>
          <ul className={styles.splitLegend}>
            {byCategory.map((c) => (
              <li key={c.category} data-category={c.category}>
                <span className={styles.splitName}>{messages.trips.categories[c.category]}</span>
                <span className={styles.splitAmount}>{money(locale, c.total, home)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {expenses.length === 0 ? (
        <p className={styles.muted}>{messages.trips.noExpenses}</p>
      ) : (
        // Each expense behind one line (2026-12-10 design): the card shows the totals by category.
        <details className={styles.expenseList}>
          <summary className={styles.expenseSummary}>
            {format(messages.trips.expensesShow, { count: expenses.length })}
          </summary>
          <ul className={styles.expenses}>
            {expenses.map((expense) => {
              const converted =
                expense.currency !== home && rates
                  ? convert(expense.amount, expense.currency, home, rates)
                  : undefined;
              const amount = money(locale, expense.amount, expense.currency);
              return (
                <li key={expense.id} className={styles.expense}>
                  <span className={styles.stopText}>
                    <span className={styles.expenseName}>
                      {expense.note ?? messages.trips.categories[expense.category]}
                    </span>
                    <span className={styles.stopMeta}>
                      {[
                        expense.note ? messages.trips.categories[expense.category] : undefined,
                        converted !== undefined ? `≈ ${money(locale, converted, home)}` : undefined,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <span className={styles.expenseAmount}>{amount}</span>
                  <RowMenu
                    label={format(messages.trips.actions, { item: amount })}
                    items={[
                      {
                        label: messages.trips.remove,
                        danger: true,
                        onSelect: () => {
                          const before = [...expenses];
                          void onChange(expenses.filter((e) => e.id !== expense.id)).then(
                            (ok) => ok && onRemoved(expense, before),
                          );
                        },
                      },
                    ]}
                  />
                </li>
              );
            })}
          </ul>
        </details>
      )}

      {adding ? (
        <ExpenseForm
          options={options}
          initialCurrency={currencies[0] ?? home}
          onCancel={() => setAdding(false)}
          onAdd={async (expense) => {
            const ok = await onChange([...expenses, expense]);
            if (ok) track({ name: 'expense_added' });
            return ok;
          }}
        />
      ) : (
        <button type="button" className={styles.secondary} onClick={() => setAdding(true)}>
          <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M8 3.5v9M3.5 8h9" />
          </svg>
          {messages.trips.addExpense}
        </button>
      )}

      <p className={styles.hintLine}>
        {[
          messages.trips.spendingPrivate,
          expenses.length > 0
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
      </p>
    </section>
  );
}

function ExpenseForm({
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
  const messages = useMessages();
  const locale = useLocale();
  const id = useId();
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(initialCurrency);
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [note, setNote] = useState('');
  const value = Number(amount.replace(',', '.'));
  const valid = Number.isFinite(value) && value > 0;
  const currencyName = (code: string) => {
    try {
      return new Intl.DisplayNames(locale, { type: 'currency' }).of(code) ?? code;
    } catch {
      return code;
    }
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!valid) return;
    const ok = await onAdd({
      id: newId(),
      amount: value,
      currency,
      category,
      ...(note.trim() ? { note: note.trim() } : {}),
    });
    if (ok) {
      // Ready for the next one, in the same currency.
      setAmount('');
      setNote('');
    }
  }

  return (
    <BusyForm
      className={styles.form}
      aria-label={messages.trips.addExpense}
      onSubmit={submit}
      onKeyDown={(event) => event.key === 'Escape' && onCancel()}
    >
      <div className={styles.fields}>
        <label className={styles.field}>
          <span className={styles.label}>{messages.trips.amount}</span>
          <input
            className={styles.input}
            value={amount}
            inputMode="decimal"
            // The form opens because the user asked to add spending.
            autoFocus
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
        <label className={styles.field} htmlFor={`${id}-currency`}>
          <span className={styles.label}>{messages.trips.currency}</span>
          <select
            id={`${id}-currency`}
            className={styles.input}
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
          >
            {options.map((code) => (
              <option key={code} value={code}>
                {code} · {currencyName(code)}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field} htmlFor={`${id}-category`}>
          <span className={styles.label}>{messages.trips.category}</span>
          <select
            id={`${id}-category`}
            className={styles.input}
            value={category}
            onChange={(event) => setCategory(event.target.value as ExpenseCategory)}
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {messages.trips.categories[c]}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          <span className={styles.label}>{messages.trips.note}</span>
          <input
            className={styles.input}
            value={note}
            maxLength={EXPENSE_NOTE_MAX_LENGTH}
            placeholder={messages.trips.notePlaceholder}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
      </div>
      <div className={styles.buttons}>
        <button type="button" className={styles.secondary} onClick={onCancel}>
          {messages.trips.cancel}
        </button>
        <button type="submit" className={styles.primary} disabled={!valid}>
          {messages.trips.save}
        </button>
      </div>
    </BusyForm>
  );
}
