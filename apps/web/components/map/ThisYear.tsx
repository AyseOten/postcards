'use client';

import { useMemo, useState } from 'react';
import { getYearSummary, type CountryCode, type CountryMark } from '@postcards/core';
import { format } from '@postcards/i18n';
import { useMessages } from '../I18nProvider';
import { flagEmoji } from './flag';
import styles from './ThisYear.module.css';

/** Flags shown before "+N"; the rest are counted. */
const MAX_FLAGS = 12;

interface ThisYearProps {
  marks: readonly CountryMark[];
  nameOf: (code: CountryCode) => string;
}

/** "Bu yıl" card under the map: countries added to the map this calendar year, as flags. */
export function ThisYear({ marks, nameOf }: ThisYearProps) {
  const messages = useMessages();
  // The year is read once on the client, so a card left open over New Year keeps its year.
  const [year] = useState(() => new Date().getFullYear());
  const summary = useMemo(() => getYearSummary(marks, year), [marks, year]);
  const flags = summary.added.slice(-MAX_FLAGS).reverse();
  const hidden = summary.added.length - flags.length;

  return (
    <section className={styles.card} aria-labelledby="this-year-title">
      <div className={styles.header}>
        <h2 id="this-year-title" className={styles.title}>
          {messages.year.title}
        </h2>
        <span className={styles.year}>{year}</span>
      </div>
      <p className={styles.subtitle}>{format(messages.year.subtitle, { year })}</p>

      {summary.added.length || summary.wishlistAdded ? (
        <div className={styles.body}>
          <dl className={styles.numbers}>
            <div className={styles.item}>
              <dt className={styles.label}>{messages.year.newCountries}</dt>
              <dd className={styles.value}>+{summary.added.length}</dd>
            </div>
            <div className={styles.item}>
              <dt className={styles.label}>{messages.year.wishlist}</dt>
              <dd className={styles.value}>+{summary.wishlistAdded}</dd>
            </div>
          </dl>
          {flags.length > 0 && (
            <ul className={styles.flags}>
              {flags.map((code) => (
                <li key={code} className={styles.flag} title={nameOf(code)}>
                  <span aria-hidden="true">{flagEmoji(code)}</span>
                  <span className="visually-hidden">{nameOf(code)}</span>
                </li>
              ))}
              {hidden > 0 && <li className={styles.more}>+{hidden}</li>}
            </ul>
          )}
        </div>
      ) : (
        <p className={styles.none}>{messages.year.none}</p>
      )}
    </section>
  );
}
