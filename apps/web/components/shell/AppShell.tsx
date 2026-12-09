import Link from 'next/link';
import type { ReactNode } from 'react';
import { BRAND } from '@postcards/core';
import type { Locale } from '@postcards/i18n';
import { LanguageButton } from '../LanguageButton';
import { SettingsButton } from '../SettingsButton';
import { SyncProvider } from '../SyncProvider';
import { ThemeButton } from '../ThemeButton';
import styles from './AppShell.module.css';
import { TabNav } from './TabNav';

/**
 * A globe in a navy circle (2026-12-08, the product owner liked Stitch's mark): a meridian, an
 * equator and two parallels. Decorative; the name is next to it.
 */
function BrandMark() {
  return (
    <span className={styles.mark} aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false">
        <circle cx="12" cy="12" r="8" />
        <ellipse cx="12" cy="12" rx="3.6" ry="8" />
        <path d="M4 12h16M5.6 7.5h12.8M5.6 16.5h12.8" />
      </svg>
    </span>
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
          <SettingsButton />
        </div>
      </header>
      <main className={styles.main}>
        {/* Ongoing sync for a signed-in device, on every page (ADR 0034). */}
        <SyncProvider>{children}</SyncProvider>
      </main>
    </div>
  );
}
