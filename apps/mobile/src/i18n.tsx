import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { getLocales } from 'expo-localization';
import { DEFAULT_LOCALE, getMessages, isLocale, type Locale, type Messages } from '@postcards/i18n';
import { preferences } from './repositories';

/**
 * The phone's languages in order of preference → the first one we have, else Turkish
 * (SPEC.md §5.14). A language picked in Ayarlar overrides it (AppLanguage below).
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

interface LanguageChoice {
  /** The language picked in Ayarlar; undefined follows the device. */
  chosen?: Locale;
  choose(locale: Locale | undefined): Promise<void>;
}

const LanguageContext = createContext<LanguageChoice>({ choose: async () => undefined });

/**
 * The app's language: the one picked in Ayarlar (saved in the preferences), else the device's
 * (Phase 6 spec §4). Wraps I18nProvider, so the whole app switches at once.
 */
export function AppLanguage({ children }: { children: ReactNode }) {
  const [chosen, setChosen] = useState<Locale>();
  useEffect(() => {
    let active = true;
    void preferences.getLanguage().then((code) => {
      if (active && code && isLocale(code)) setChosen(code);
    });
    return () => {
      active = false;
    };
  }, []);
  const choose = useCallback(async (locale: Locale | undefined) => {
    setChosen(locale);
    await preferences.setLanguage(locale);
  }, []);
  return (
    <LanguageContext.Provider value={{ ...(chosen ? { chosen } : {}), choose }}>
      <I18nProvider locale={chosen ?? deviceLocale()}>{children}</I18nProvider>
    </LanguageContext.Provider>
  );
}

export function useLanguageChoice(): LanguageChoice {
  return useContext(LanguageContext);
}
