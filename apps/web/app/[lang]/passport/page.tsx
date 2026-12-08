import { getStampShape, listMarkable } from '@postcards/core';
import { getMessages } from '@postcards/i18n';
import { AccountSection } from '../../../components/AccountSection';
import { HomeCurrencySelect } from '../../../components/HomeCurrencySelect';
import { LanguageSwitcher } from '../../../components/LanguageSwitcher';
import { PassportView } from '../../../components/passport/PassportView';
import { ThemeToggle } from '../../../components/ThemeToggle';
import { pageLocale, type LocaleParams } from '../../../lib/page-locale';
import styles from './page.module.css';

/** The Pasaport tab: cover, numbers, stamps and collections (SPEC.md §5.5), then settings (§5.14). */
export default async function Page(props: LocaleParams) {
  const messages = getMessages(await pageLocale(props));
  return (
    <>
      <h1 className="visually-hidden">{messages.nav.passport}</h1>
      <PassportView
        outlines={listMarkable()
          .filter((c) => getStampShape(c.code))
          .map((c) => c.code)}
      >
        <AccountSection />
        <section className={styles.settings} aria-labelledby="settings-title">
          <h2 id="settings-title" className={styles.title}>
            {messages.settings.title}
          </h2>
          {/* Visible row labels; the controls carry the same names for screen readers. */}
          <div className={styles.row}>
            <span className={styles.label} aria-hidden="true">
              {messages.language.label}
            </span>
            <LanguageSwitcher />
          </div>
          <div className={styles.row}>
            <span className={styles.label} aria-hidden="true">
              {messages.theme.label}
            </span>
            <ThemeToggle />
          </div>
          <div className={styles.row}>
            <span className={styles.label} aria-hidden="true">
              {messages.settings.homeCurrency}
            </span>
            <HomeCurrencySelect />
          </div>
        </section>
      </PassportView>
    </>
  );
}
