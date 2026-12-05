'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { DEFAULT_LOCALE, getMessages, type Locale, type Messages } from '@postcards/i18n';

interface I18nValue {
  locale: Locale;
  messages: Messages;
}

// Without a provider (unit tests), components fall back to the default locale.
const I18nContext = createContext<I18nValue>({
  locale: DEFAULT_LOCALE,
  messages: getMessages(DEFAULT_LOCALE),
});

/**
 * Gives client components the current locale and its messages. The layout passes only the
 * current locale's messages, so the other languages are not sent to the browser.
 */
export function I18nProvider({
  locale,
  messages,
  children,
}: I18nValue & { children: ReactNode }) {
  return <I18nContext.Provider value={{ locale, messages }}>{children}</I18nContext.Provider>;
}

export function useMessages(): Messages {
  return useContext(I18nContext).messages;
}

export function useLocale(): Locale {
  return useContext(I18nContext).locale;
}
