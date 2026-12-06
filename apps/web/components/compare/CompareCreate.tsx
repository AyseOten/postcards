'use client';

import Link from 'next/link';
import type { MarksRepository } from '@postcards/data';
import { marksRepository } from '../../lib/repositories';
import { useLocale, useMessages } from '../I18nProvider';
import { useMarks } from '../map/useMarks';
import { CompareLinkForm } from './CompareLinkForm';
import styles from './Compare.module.css';

/** The Friends tab, first version (SPEC.md §5.12): create a compare link. */
export function CompareCreate({ repository = marksRepository }: { repository?: MarksRepository }) {
  const messages = useMessages();
  const locale = useLocale();
  const { marks, loaded } = useMarks(repository);
  const hasMarks = marks.length > 0;

  return (
    <section className={`${styles.card} ${styles.narrow}`} aria-labelledby="compare-create-title">
      <div className={styles.cardHead}>
        <span className={styles.badge} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="1.4rem" height="1.4rem" focusable="false">
            <circle cx="9" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
            <circle cx="15" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        </span>
        <h2 id="compare-create-title" className={styles.title}>
          {messages.compare.title}
        </h2>
      </div>
      <p className={styles.text}>{messages.compare.intro}</p>
      {!loaded ? null : hasMarks ? (
        <CompareLinkForm marks={marks} event="compare_created" action={messages.compare.create} />
      ) : (
        <div className={styles.empty}>
          <p>{messages.compare.needMarks}</p>
          <Link href={`/${locale}`} className={styles.primary}>
            {messages.compare.toMap}
          </Link>
        </div>
      )}
    </section>
  );
}
