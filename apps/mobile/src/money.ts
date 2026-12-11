import { useEffect, useState } from 'react';
import { defaultHomeCurrency } from '@postcards/app';
import type { Rates } from '@postcards/core';
import { apiUrl } from './api';
import { useI18n } from './i18n';
import { preferences, rates as ratesRepo } from './repositories';

/**
 * The home currency and the latest rates on the phone (Phase 6 spec §5): the saved ones at once,
 * then fresh ones from the web's /api/rates when online, so no key and no outside service is
 * called from the app.
 */
export function useMoney() {
  const { locale } = useI18n();
  const [home, setHome] = useState(defaultHomeCurrency(locale));
  const [rates, setRates] = useState<Rates>();
  useEffect(() => {
    let active = true;
    void preferences.getHomeCurrency().then((code) => active && code && setHome(code));
    void ratesRepo.get().then((saved) => active && saved && setRates((r) => r ?? saved));
    fetch(apiUrl('/api/rates'))
      .then((response) => (response.ok ? (response.json() as Promise<Rates>) : undefined))
      .then((fresh) => {
        if (!active || !fresh?.date || !fresh.perEuro) return;
        setRates(fresh);
        void ratesRepo.set(fresh).catch(() => undefined);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  return { home, rates };
}
