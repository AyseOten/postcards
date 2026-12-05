'use client';

import { useMessages } from '../I18nProvider';
import styles from './MapEmpty.module.css';

/** Shown on the map until the first mark (SPEC.md §5.16): a friendly first step. */
export function MapEmpty() {
  const messages = useMessages();
  return (
    <div className={styles.empty}>
      <svg className={styles.pin} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" />
        <circle cx="12" cy="10" r="2.6" />
      </svg>
      <span className={styles.text}>
        <strong className={styles.title}>{messages.map.emptyTitle}</strong>
        <span className={styles.mouse}>{messages.map.emptyMouse}</span>
        <span className={styles.touch}>{messages.map.emptyTouch}</span>
      </span>
    </div>
  );
}
