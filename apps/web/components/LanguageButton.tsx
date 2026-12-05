'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LOCALES, LOCALE_NAMES, format } from '@postcards/i18n';
import { switchLocalePath } from '../lib/locale';
import { useLocale, useMessages } from './I18nProvider';
import styles from './ThemeButton.module.css';

/**
 * One small language button for the header, like the day/night button: shows the current
 * language (TR) and switches to the next one. All languages are listed in Pasaport → Ayarlar.
 */
export function LanguageButton() {
  const messages = useMessages();
  const locale = useLocale();
  const pathname = usePathname() ?? `/${locale}`;
  const next = LOCALES[(LOCALES.indexOf(locale) + 1) % LOCALES.length] ?? locale;
  const label = `${locale.toUpperCase()} · ${format(messages.language.switchTo, { language: LOCALE_NAMES[next] })}`;

  return (
    <Link
      className={styles.button}
      href={switchLocalePath(pathname, next)}
      hrefLang={next}
      aria-label={label}
      title={label}
    >
      <span className={styles.code}>{locale.toUpperCase()}</span>
    </Link>
  );
}
