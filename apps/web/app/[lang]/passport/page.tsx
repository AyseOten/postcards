import { getMessages } from '@postcards/i18n';
import { LanguageSwitcher } from '../../../components/LanguageSwitcher';
import { ComingSoon } from '../../../components/shell/ComingSoon';
import { ThemeToggle } from '../../../components/ThemeToggle';
import { pageLocale, type LocaleParams } from '../../../lib/page-locale';
import styles from './page.module.css';

/** Stats, stamps and collections come later; settings are already here (SPEC.md §5.14). */
export default async function Page(props: LocaleParams) {
  const messages = getMessages(await pageLocale(props));
  return (
    <>
      <ComingSoon tab="passport" messages={messages} />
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
    </>
  );
}
