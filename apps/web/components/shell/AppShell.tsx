import Link from 'next/link';
import type { ReactNode } from 'react';
import { BRAND } from '@postcards/core';
import type { Locale } from '@postcards/i18n';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { ThemeButton } from '../ThemeButton';
import styles from './AppShell.module.css';
import { TabNav } from './TabNav';

/**
 * Header with the brand and the tabs, then the page. On narrow screens the tabs become a bottom
 * bar and the language and theme controls move to Pasaport → Ayarlar (SPEC.md §5.13, §5.14).
 */
export function AppShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link href={`/${locale}`} className={styles.brand}>
          {BRAND.name}
        </Link>
        <TabNav />
        <div className={styles.controls}>
          {/* The language switch is in Pasaport → Ayarlar on narrow screens. */}
          <div className={styles.wideOnly}>
            <LanguageSwitcher compact />
          </div>
          <ThemeButton />
        </div>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
