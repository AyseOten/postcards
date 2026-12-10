import { createContext, useContext, type ReactNode } from 'react';
import { getLocales } from 'expo-localization';
import { DEFAULT_LOCALE, getMessages, isLocale, type Locale, type Messages } from '@postcards/i18n';

/**
 * The phone's languages in order of preference → the first one we have, else Turkish
 * (SPEC.md §5.14). A language picked in Ayarlar will override this in step 6.
 */
export function deviceLocale(): Locale {
  for (const { languageCode } of getLocales()) {
    if (languageCode && isLocale(languageCode)) return languageCode;
  }
  return DEFAULT_LOCALE;
}

interface I18n {
  locale: Locale;
  messages: Messages;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <I18nContext.Provider value={{ locale, messages: getMessages(locale) }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n needs an I18nProvider');
  return value;
}
