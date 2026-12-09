'use client';

import { useEffect, useId, useState } from 'react';
import type { PreferencesRepository } from '@postcards/data';
import { preferencesRepository } from '../lib/repositories';
import { useLocale, useMessages } from './I18nProvider';
import { defaultHomeCurrency, guessHomeCurrency } from './useMoney';
import styles from './HomeCurrencySelect.module.css';

/** Common currencies first; any ECB currency can be chosen (Phase 3 spec §5.6). */
const CURRENCIES = [
  'TRY',
  'EUR',
  'USD',
  'GBP',
  'CHF',
  'JPY',
  'AUD',
  'CAD',
  'CNY',
  'DKK',
  'NOK',
  'SEK',
  'PLN',
  'CZK',
  'HUF',
  'RON',
  'BGN',
  'ISK',
  'KRW',
  'INR',
  'IDR',
  'MYR',
  'SGD',
  'THB',
  'PHP',
  'HKD',
  'NZD',
  'MXN',
  'BRL',
  'ZAR',
  'ILS',
];

/** "Ana para birimi" in Pasaport → Ayarlar: the currency trip spending is totalled in. */
export function HomeCurrencySelect({
  repository = preferencesRepository,
}: {
  repository?: PreferencesRepository;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const id = useId();
  const [value, setValue] = useState(defaultHomeCurrency(locale));

  useEffect(() => {
    let active = true;
    void repository.getHomeCurrency().then((code) => {
      if (!active) return;
      if (code) setValue(code);
      // No choice yet: show the currency of the visitor's country (2026-12-08).
      else void guessHomeCurrency().then((guess) => active && guess && setValue(guess));
    });
    return () => {
      active = false;
    };
  }, [repository]);

  /** "₺ TRY": the symbol and the code, as in the Stitch design. */
  const short = (code: string) => {
    try {
      const symbol =
        new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: code,
          currencyDisplay: 'narrowSymbol',
        })
          .formatToParts(0)
          .find((part) => part.type === 'currency')?.value ?? code;
      return symbol === code ? code : `${symbol} ${code}`;
    } catch {
      return code;
    }
  };

  const name = (code: string) => {
    try {
      return new Intl.DisplayNames(locale, { type: 'currency' }).of(code) ?? code;
    } catch {
      return code;
    }
  };

  return (
    <span className={styles.wrap}>
      <span className={styles.value} aria-hidden="true">
        {short(value)}
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="m7 10 5 5 5-5" />
        </svg>
      </span>
      <select
        id={id}
        className={styles.select}
        aria-label={messages.settings.homeCurrency}
        title={messages.settings.homeCurrencyHint}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          void repository.setHomeCurrency(event.target.value);
        }}
      >
        {(CURRENCIES.includes(value) ? CURRENCIES : [value, ...CURRENCIES]).map((code) => (
          <option key={code} value={code}>
            {code} · {name(code)}
          </option>
        ))}
      </select>
    </span>
  );
}
