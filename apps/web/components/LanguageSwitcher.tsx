'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LOCALES, LOCALE_NAMES } from '@postcards/i18n';
import { switchLocalePath } from '../lib/locale';
import { useLocale, useMessages } from './I18nProvider';
import styles from './LanguageSwitcher.module.css';

/**
 * Links to the same page in each language (SPEC.md §5.14). Names are in their own language.
 * `compact` shows the code (TR, EN) for the header; the accessible name still has the full name.
 */
export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const messages = useMessages();
  const locale = useLocale();
  const pathname = usePathname() ?? `/${locale}`;

  return (
    <nav aria-label={messages.language.label}>
      <ul className={compact ? `${styles.list} ${styles.compact}` : styles.list}>
        {LOCALES.map((option) => (
          <li key={option}>
            <Link
              className={styles.link}
              href={switchLocalePath(pathname, option)}
              lang={option}
              hrefLang={option}
              aria-current={option === locale ? 'true' : undefined}
              aria-label={compact ? `${LOCALE_NAMES[option]} (${option.toUpperCase()})` : undefined}
              title={compact ? LOCALE_NAMES[option] : undefined}
            >
              {compact ? option.toUpperCase() : LOCALE_NAMES[option]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
