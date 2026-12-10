/** The home currency before the user picks one: TRY in Turkish, EUR otherwise (§5.6). */
export const defaultHomeCurrency = (locale: string) => (locale === 'tr' ? 'TRY' : 'EUR');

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
