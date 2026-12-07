'use client';

import Link from 'next/link';
import type { MarksRepository } from '@postcards/data';
import { marksRepository } from '../../lib/repositories';
import { useLocale, useMessages } from '../I18nProvider';
import { TravelStats } from '../map/TravelStats';
import { useMarks } from '../map/useMarks';
import { CompareLinkForm } from './CompareLinkForm';
import styles from './Compare.module.css';

/**
 * The Friends tab (SPEC.md §5.12): "Senin haritan" on top (what the friend will see), then the
 * compare link form, with "Nasıl çalışır?" beside it on wide screens and under it on phones
 * (2026-12-07: the page looked empty).
 */
export function CompareCreate({ repository = marksRepository }: { repository?: MarksRepository }) {
  const messages = useMessages();
  const locale = useLocale();
  const { marks, loaded } = useMarks(repository);
  const hasMarks = marks.length > 0;

  const steps = [
    { ink: 'blush', title: messages.compare.steps.create, text: messages.compare.steps.createText },
    { ink: 'sage', title: messages.compare.steps.send, text: messages.compare.steps.sendText },
    { ink: 'sky', title: messages.compare.steps.compare, text: messages.compare.steps.compareText },
  ];

  return (
    <div className={styles.createLayout}>
      {hasMarks && (
        <section className={styles.yourMap} aria-labelledby="compare-your-map">
          <div className={styles.yourMapHead}>
            <h2 id="compare-your-map" className={styles.title}>
              {messages.compare.yourMap}
            </h2>
            <p className={styles.hint}>{messages.compare.yourMapHint}</p>
          </div>
          <TravelStats marks={marks} loaded={loaded} />
        </section>
      )}
      <section className={styles.card} aria-labelledby="compare-create-title">
        <div className={styles.cardHead}>
          <span className={styles.badge} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="1.25rem" height="1.25rem" focusable="false">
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

      <section className={styles.steps} aria-labelledby="compare-steps-title">
        <h2 id="compare-steps-title" className={styles.stepsTitle}>
          {messages.compare.steps.title}
        </h2>
        <ol className={styles.stepList}>
          {steps.map((step, index) => (
            <li key={step.title} className={styles.step} data-ink={step.ink}>
              <span className={styles.stepNumber} aria-hidden="true">
                {index + 1}
              </span>
              <span className={styles.stepText}>
                <strong>{step.title}</strong>
                <span>{step.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
