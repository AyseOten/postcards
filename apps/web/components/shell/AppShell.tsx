import Link from 'next/link';
import type { ReactNode } from 'react';
import { BRAND } from '@postcards/core';
import type { Locale } from '@postcards/i18n';
import { LanguageButton } from '../LanguageButton';
import { ThemeButton } from '../ThemeButton';
import styles from './AppShell.module.css';
import { TabNav } from './TabNav';

/** A postmark: a round stamp with wavy cancel lines. Decorative; the name is next to it. */
function BrandMark() {
  return (
    <svg className={styles.mark} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <circle cx="13" cy="16" r="10" />
      <circle cx="13" cy="16" r="6.5" strokeDasharray="2 2" />
      <path d="M17 11c2-1.6 3.6-1.6 5.6 0s3.6 1.6 5.6 0M17 16c2-1.6 3.6-1.6 5.6 0s3.6 1.6 5.6 0M17 21c2-1.6 3.6-1.6 5.6 0s3.6 1.6 5.6 0" />
    </svg>
  );
}

/**
 * Header with the brand and the tabs, then the page. On narrow screens the tabs become a bottom
 * bar and the language and theme controls move to Pasaport → Ayarlar (SPEC.md §5.13, §5.14).
 */
export function AppShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link href={`/${locale}`} className={styles.brand}>
          <BrandMark />
          <span>{BRAND.name}</span>
        </Link>
        <TabNav />
        <div className={styles.controls}>
          <LanguageButton />
          <ThemeButton />
        </div>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
