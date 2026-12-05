'use client';

import { useEffect, useId, useRef } from 'react';
import { MARK_STATUSES, type MarkStatus } from '@postcards/core';
import { StatusIcon } from './StatusIcon';
import styles from './StatusPanel.module.css';
import { useMessages } from '../I18nProvider';

interface StatusPanelProps {
  placeName: string;
  status: MarkStatus | undefined;
  /** Called with the tapped status; tapping the current status again removes the mark. */
  onChoose: (status: MarkStatus) => void;
  onClose: () => void;
}

/**
 * Choose Gittim / Yaşadım / İstiyorum (SPEC.md §5.1). Tapping the selected status again removes
 * the mark, so there is no separate remove button; every change can be undone (ADR 0009).
 * A card below the map on phones, so the map stays visible; a side panel from 768px.
 */
export function StatusPanel({ placeName, status, onChoose, onClose }: StatusPanelProps) {
  const messages = useMessages();
  // Three buttons side by side need the short wishlist label (ADR 0003).
  const label = {
    visited: messages.status.visited,
    lived: messages.status.lived,
    wishlist: messages.status.wishlistShort,
  };
  const titleId = useId();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, [placeName]);

  return (
    <section
      className={styles.panel}
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    >
      <div className={styles.header}>
        <h2 id={titleId} ref={heading} tabIndex={-1} className={styles.title}>
          {placeName}
        </h2>
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label={messages.map.close}
        >
          ×
        </button>
      </div>
      <p className={styles.hint}>{messages.map.panelHint}</p>
      <div className={styles.options}>
        {MARK_STATUSES.map((option) => (
          <button
            key={option}
            type="button"
            className={styles.option}
            data-status={option}
            aria-pressed={status === option}
            onClick={() => onChoose(option)}
          >
            <StatusIcon status={option} />
            {label[option]}
          </button>
        ))}
      </div>
    </section>
  );
}
