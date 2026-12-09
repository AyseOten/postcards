import type { Metadata } from 'next';
import Link from 'next/link';
import { getMessages } from '@postcards/i18n';
import { AccountSection } from '../../../components/AccountSection';
import { HomeCurrencySelect } from '../../../components/HomeCurrencySelect';
import { LanguageSwitcher } from '../../../components/LanguageSwitcher';
import { SettingsBack } from '../../../components/SettingsBack';
import { ThemeToggle } from '../../../components/ThemeToggle';
import { pageLocale, type LocaleParams } from '../../../lib/page-locale';
import styles from './page.module.css';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const messages = getMessages(await pageLocale(props));
  return { title: messages.settings.title };
}

/** "Ayarlar" (Stitch design, 2026-12-09): the account, the app's preferences and the data. */
export default async function Page(props: LocaleParams) {
  const locale = await pageLocale(props);
  const messages = getMessages(locale);
  return (
    <div className={styles.page}>
      <SettingsBack fallback={`/${locale}`} />
      <header className={styles.head}>
        <h1 className={styles.title}>{messages.settings.title}</h1>
        <p className={styles.subtitle}>{messages.settings.subtitle}</p>
      </header>
      <AccountSection embedded>
        <div className={styles.row}>
          <span className={styles.label} aria-hidden="true">
            <strong>{messages.language.label}</strong>
            <span>{messages.settings.languageHint}</span>
          </span>
          <LanguageSwitcher />
        </div>
        <div className={styles.row}>
          <span className={styles.label} aria-hidden="true">
            <strong>{messages.settings.homeCurrency}</strong>
            <span>{messages.settings.currencyHint}</span>
          </span>
          <HomeCurrencySelect />
        </div>
        <div className={styles.row} data-theme-row>
          <span className={styles.label} aria-hidden="true">
            <strong>{messages.theme.label}</strong>
            <span>{messages.settings.themeHint}</span>
          </span>
          <ThemeToggle />
        </div>
      </AccountSection>
      {/* App Store 5.1.1: the privacy policy and the terms, always one tap away. */}
      <nav className={styles.legal} aria-label={messages.legal.links}>
        <Link href={`/${locale}/privacy`}>{messages.legal.privacyTitle}</Link>
        <span aria-hidden="true">·</span>
        <Link href={`/${locale}/terms`}>{messages.legal.termsTitle}</Link>
      </nav>
    </div>
  );
}
