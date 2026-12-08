import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { Expense, Rates } from '@postcards/core';
import type { PreferencesRepository, RatesRepository } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { Spending } from '../components/trips/Spending';
import { setAnalyticsSink, type AnalyticsEvent } from '../lib/analytics';

const m = getMessages('tr');
const rates: Rates = { date: '2026-12-05', perEuro: { JPY: 160, TRY: 36, USD: 1.1 } };

const prefs = (home?: string) =>
  ({ getHomeCurrency: async () => home }) as unknown as PreferencesRepository;
const ratesRepo = (saved?: Rates): RatesRepository => ({
  get: async () => saved,
  set: jest.fn(async () => {}),
});

/** `saved: null` means no rates have been saved yet. */
async function show(expenses: Expense[], saved: Rates | null = rates, home?: string) {
  const onChange = jest.fn(async () => true);
  render(
    <Spending
      expenses={expenses}
      currencies={['JPY']}
      onChange={onChange}
      onRemoved={() => {}}
      prefs={prefs(home)}
      ratesRepo={ratesRepo(saved ?? undefined)}
    />,
  );
  await act(async () => {});
  return { onChange, section: screen.getByRole('region', { name: m.trips.spending }) };
}

describe('trip spending (Phase 3 spec §5.6)', () => {
  const events: AnalyticsEvent[] = [];
  beforeEach(() => {
    events.length = 0;
    setAnalyticsSink((e) => events.push(e));
  });
  afterEach(() => setAnalyticsSink(undefined));

  it('totals in the home currency with the date of the rates, and splits by category', async () => {
    const { section } = await show([
      { id: '1', amount: 16000, currency: 'JPY', category: 'food' },
      { id: '2', amount: 100, currency: 'EUR', category: 'stay' },
    ]);
    // 16,000 JPY = 100 EUR; 200 EUR = 7,200 TRY.
    expect(section).toHaveTextContent(/Toplam.*7\.200/);
    expect(section).toHaveTextContent('Kur: 5 Ara');
    expect(section).toHaveTextContent(m.trips.categories.food);
    expect(section).toHaveTextContent(m.trips.categories.stay);
  });

  it('uses the saved home currency and names what it cannot convert', async () => {
    const { section } = await show(
      [
        { id: '1', amount: 110, currency: 'USD', category: 'food' },
        { id: '2', amount: 5, currency: 'XAF', category: 'other' },
      ],
      rates,
      'EUR',
    );
    expect(section).toHaveTextContent(/Toplam.*100/);
    expect(section).toHaveTextContent('XAF çevrilemedi.');
  });

  it('never shows ₺0 for a currency without a rate: it adds it in its own currency', async () => {
    const { section } = await show([{ id: '1', amount: 70000, currency: 'MVR', category: 'food' }]);
    expect(section).toHaveTextContent(/Toplam: MVR\s?70\.000/);
    expect(section).not.toHaveTextContent(/Toplam: ₺0/);
  });

  it('shows the converted total plus what it could not convert', async () => {
    const mixed = await show([
      { id: '1', amount: 70000, currency: 'MVR', category: 'food' },
      { id: '2', amount: 100, currency: 'EUR', category: 'stay' },
    ]);
    expect(mixed.section).toHaveTextContent(/Toplam: ₺3\.600 \+ MVR\s?70\.000/);
  });

  it('says so when there are no rates yet (offline at first use)', async () => {
    const { section } = await show(
      [{ id: '1', amount: 1000, currency: 'JPY', category: 'food' }],
      null,
    );
    expect(section).toHaveTextContent(m.trips.ratesMissing);
  });

  it('adds an expense in the trip country’s currency, counting it without the amount', async () => {
    const { onChange, section } = await show([]);
    fireEvent.click(within(section).getByRole('button', { name: m.trips.addExpense }));
    const form = within(section).getByRole('form', { name: m.trips.addExpense });
    expect(within(form).getByRole('combobox', { name: m.trips.currency })).toHaveValue('JPY');
    fireEvent.change(within(form).getByRole('textbox', { name: m.trips.amount }), {
      target: { value: '1200,50' },
    });
    await act(async () => {
      fireEvent.click(within(form).getByRole('button', { name: m.trips.save }));
    });
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ amount: 1200.5, currency: 'JPY', category: 'food' }),
    ]);
    expect(events).toEqual([{ name: 'expense_added' }]);
  });
});
