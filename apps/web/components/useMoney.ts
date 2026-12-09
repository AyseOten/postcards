'use client';

import { useEffect, useState } from 'react';
import type { Rates } from '@postcards/core';
import type { PreferencesRepository, RatesRepository } from '@postcards/data';
import { preferencesRepository, ratesRepository } from '../lib/repositories';
import { useLocale } from './I18nProvider';

/** The home currency before the user picks one: TRY in Turkish, EUR otherwise (§5.6). */
export const defaultHomeCurrency = (locale: string) => (locale === 'tr' ? 'TRY' : 'EUR');

let located: Promise<{ currency?: string; country?: string }> | undefined;

/** The visitor's country and its currency, from `/api/home-currency`, asked once per page load. */
function locate(): Promise<{ currency?: string; country?: string }> {
  if (typeof fetch !== 'function') return Promise.resolve({});
  located ??= fetch('/api/home-currency')
    .then((response): Promise<{ currency?: string; country?: string }> | Record<string, never> =>
      response.ok ? (response.json() as Promise<{ currency?: string; country?: string }>) : {},
    )
    .catch(() => ({}));
  return located;
}

/** Forgets the located country, so tests can answer again. */
export function forgetLocation(): void {
  located = undefined;
}

/**
 * The visitor's country (ISO alpha-2) from the request's IP, or undefined when unknown (local
 * development, offline). Never stored.
 */
export function guessCountry(): Promise<string | undefined> {
  return locate().then(({ country }) =>
    country && /^[A-Z]{2}$/.test(country) ? country : undefined,
  );
}

/**
 * The currency of the visitor's country, from `/api/home-currency` (2026-12-08: "konuma göre"),
 * asked once per page load. Used only until the user picks one in Ayarlar; never saved.
 */
export function guessHomeCurrency(): Promise<string | undefined> {
  return locate().then(({ currency }) =>
    currency && /^[A-Z]{3}$/.test(currency) ? currency : undefined,
  );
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

/**
 * Whether to show notes written for Turkish passports (visa, Schengen numbers, the visa cascade):
 * only to visitors in Türkiye (2026-12-09, product owner: "vize kısmı sadece Türkiye'dekilere
 * görünsün"). When the country is unknown, it falls back to the Turkish language.
 */
export function useTurkishVisaNotes(): boolean {
  const locale = useLocale();
  const [country, setCountry] = useState<string>();
  useEffect(() => {
    let active = true;
    void guessCountry().then((code) => active && setCountry(code));
    return () => {
      active = false;
    };
  }, []);
  return country ? country === 'TR' : locale === 'tr';
}
