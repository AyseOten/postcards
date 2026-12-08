'use client';

import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import {
  convert,
  EXPENSE_CATEGORIES,
  EXPENSE_NOTE_MAX_LENGTH,
  totalIn,
  type Expense,
  type ExpenseCategory,
  type Rates,
} from '@postcards/core';
import type { PreferencesRepository, RatesRepository } from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { newId } from '../../lib/id';
import { preferencesRepository, ratesRepository } from '../../lib/repositories';
import { useLocale, useMessages } from '../I18nProvider';
import styles from './Trips.module.css';

/** The home currency before the user picks one: TRY in Turkish, EUR otherwise (§5.6). */
export const defaultHomeCurrency = (locale: string) => (locale === 'tr' ? 'TRY' : 'EUR');

/**
 * The home currency and the latest rates: the saved ones at once, then fresh ones from
 * `/api/rates` when online (saved again for offline use).
 */
export function useMoney(
  prefs: PreferencesRepository = preferencesRepository,
  ratesRepo: RatesRepository = ratesRepository,
) {
  const locale = useLocale();
  const [home, setHome] = useState(defaultHomeCurrency(locale));
  const [rates, setRates] = useState<Rates>();

  useEffect(() => {
    let active = true;
    void prefs.getHomeCurrency().then((code) => active && code && setHome(code));
    void ratesRepo.get().then((saved) => active && saved && setRates((r) => r ?? saved));
    if (typeof fetch !== 'function')
      return () => {
        active = false;
      };
    fetch('/api/rates')
      .then((response) => (response.ok ? (response.json() as Promise<Rates>) : undefined))
      .then((fresh) => {
        if (!active || !fresh?.date || !fresh.perEuro) return;
        setRates(fresh);
        void ratesRepo.set(fresh).catch(() => {});
      })
      .catch(() => {
        // Offline: the saved rates stay.
      });
    return () => {
      active = false;
    };
  }, [prefs, ratesRepo]);

  return { home, rates };
}

const money = (locale: string, amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: amount >= 100 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString(locale)} ${currency}`;
  }
};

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

  return (
    <section className={styles.card2} aria-labelledby="trip-spending">
      <h2 id="trip-spending" className={styles.sectionTitle}>
        {messages.trips.spending}
      </h2>
      <p className={styles.hintLine}>{messages.trips.spendingPrivate}</p>

      {expenses.length > 0 && (
        <div className={styles.totals}>
          <p className={styles.total}>
            <span>{messages.trips.total}</span>
            <strong>{money(locale, total, home)}</strong>
          </p>
          {byCategory.length > 1 && (
            <ul className={styles.categoryTotals}>
              {byCategory.map((c) => (
                <li key={c.category}>
                  <span>{messages.trips.categories[c.category]}</span>
                  <span>{money(locale, c.total, home)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className={styles.hintLine}>
            {[
              dateLabel
                ? format(messages.trips.rateDate, { date: dateLabel })
                : messages.trips.ratesMissing,
              missing.length
                ? format(messages.trips.notConverted, { codes: missing.join(', ') })
                : undefined,
            ]
              .filter(Boolean)
              .join(' ')}
          </p>
        </div>
      )}

      {expenses.length === 0 ? (
        <p className={styles.muted}>{messages.trips.noExpenses}</p>
      ) : (
        <ul className={styles.flights}>
          {expenses.map((expense) => {
            const converted =
              expense.currency !== home && rates
                ? convert(expense.amount, expense.currency, home, rates)
                : undefined;
            return (
              <li key={expense.id} className={styles.flight}>
                <span className={styles.stopText}>
                  <span className={styles.flightRoute}>
                    {money(locale, expense.amount, expense.currency)}
                    {converted !== undefined && (
                      <span className={styles.converted}> ≈ {money(locale, converted, home)}</span>
                    )}
                  </span>
                  <span className={styles.stopMeta}>
                    {[messages.trips.categories[expense.category], expense.note]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                <button
                  type="button"
                  className={styles.secondary}
                  aria-label={`${messages.trips.remove}: ${money(locale, expense.amount, expense.currency)}`}
                  onClick={() => {
                    const before = [...expenses];
                    void onChange(expenses.filter((e) => e.id !== expense.id)).then(
                      (ok) => ok && onRemoved(expense, before),
                    );
                  }}
                >
                  {messages.trips.remove}
                </button>
              </li>
            );
          })}
        </ul>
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
    <form
      className={styles.form}
      aria-label={messages.trips.addExpense}
      onSubmit={(event) => void submit(event)}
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
    </form>
  );
}
