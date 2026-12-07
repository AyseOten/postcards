import { getMessages } from '@postcards/i18n';
import { LanguageSwitcher } from '../../../components/LanguageSwitcher';
import { PassportView } from '../../../components/passport/PassportView';
import { countryPhotos } from '../../../lib/country-photos.server';
import { ThemeToggle } from '../../../components/ThemeToggle';
import { pageLocale, type LocaleParams } from '../../../lib/page-locale';
import styles from './page.module.css';

/** The Pasaport tab: cover, numbers, stamps and collections (SPEC.md §5.5), then settings (§5.14). */
export default async function Page(props: LocaleParams) {
  const messages = getMessages(await pageLocale(props));
  return (
    <>
      <h1 className="visually-hidden">{messages.nav.passport}</h1>
      <PassportView photos={countryPhotos(500)}>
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
        </section>
      </PassportView>
    </>
  );
}
