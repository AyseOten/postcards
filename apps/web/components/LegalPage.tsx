import { BRAND } from '@postcards/core';
import { format, type Messages } from '@postcards/i18n';
import styles from './LegalPage.module.css';

/** The day the texts below were last changed; shown on both pages. */
export const LEGAL_UPDATED = '2026-12-09';

/**
 * Privacy policy or terms (App Store 5.1.1): sections from i18n, the date they last changed and
 * where to write. Plain server-rendered text, readable without JavaScript.
 */
export function LegalPage({
  messages,
  locale,
  kind,
}: {
  messages: Messages;
  locale: string;
  kind: 'privacy' | 'terms';
}) {
  const t = messages.legal;
  const date = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${LEGAL_UPDATED}T00:00:00Z`));
  const sections = kind === 'privacy' ? t.privacy : t.terms;
  return (
    <article className={styles.page}>
      <header className={styles.head}>
        <h1 className={styles.title}>{kind === 'privacy' ? t.privacyTitle : t.termsTitle}</h1>
        <p className={styles.meta}>{format(t.updated, { date })}</p>
      </header>
      {sections.map((section) => (
        <section key={section.title} className={styles.section}>
          <h2 className={styles.heading}>{section.title}</h2>
          {section.body.map((paragraph) => (
            <p key={paragraph} className={styles.paragraph}>
              {format(paragraph, { name: BRAND.name })}
            </p>
          ))}
        </section>
      ))}
      <p className={styles.contact}>
        {format(t.contact, { email: '' })}
        <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>
      </p>
    </article>
  );
}
