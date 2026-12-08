'use client';

import { useEffect, useState } from 'react';
import type { Rates } from '@postcards/core';
import type { PreferencesRepository, RatesRepository } from '@postcards/data';
import { preferencesRepository, ratesRepository } from '../lib/repositories';
import { useLocale } from './I18nProvider';

/** The home currency before the user picks one: TRY in Turkish, EUR otherwise (§5.6). */
export const defaultHomeCurrency = (locale: string) => (locale === 'tr' ? 'TRY' : 'EUR');

let guessed: Promise<string | undefined> | undefined;

/**
 * The currency of the visitor's country, from `/api/home-currency` (2026-12-08: "konuma göre"),
 * asked once per page load. Used only until the user picks one in Ayarlar; never saved.
 */
export function guessHomeCurrency(): Promise<string | undefined> {
  if (typeof fetch !== 'function') return Promise.resolve(undefined);
  guessed ??= fetch('/api/home-currency')
    .then(
      (response): Promise<{ currency?: string }> | { currency?: string } =>
        response.ok ? (response.json() as Promise<{ currency?: string }>) : {},
    )
    .then(({ currency }) => (currency && /^[A-Z]{3}$/.test(currency) ? currency : undefined))
    .catch(() => undefined);
  return guessed;
}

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
    void prefs.getHomeCurrency().then((code) => {
      if (!active) return;
      if (code) setHome(code);
      else void guessHomeCurrency().then((guess) => active && guess && setHome(guess));
    });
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

/** An amount with its currency sign; whole units from 100 up, or as many decimals as given. */
export const money = (locale: string, amount: number, currency: string, decimals?: number) => {
  try {
    const digits = decimals ?? (amount >= 100 ? 0 : 2);
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString(locale)} ${currency}`;
  }
};
