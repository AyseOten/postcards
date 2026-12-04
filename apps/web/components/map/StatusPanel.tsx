'use client';

import { useEffect, useId, useRef } from 'react';
import { MARK_STATUSES, type MarkStatus } from '@postcards/core';
import { getMessages } from '@postcards/i18n';
import { StatusIcon } from './StatusIcon';
import styles from './StatusPanel.module.css';

interface StatusPanelProps {
  placeName: string;
  status: MarkStatus | undefined;
  onChoose: (status: MarkStatus) => void;
  onRemove: () => void;
  onClose: () => void;
}

/**
 * Choose Gittim / Yaşadım / İstiyorum, or remove (SPEC.md §5.1). A card below the map on
 * phones, so the map stays visible; a side panel from 768px (ADR 0009).
 */
export function StatusPanel({ placeName, status, onChoose, onRemove, onClose }: StatusPanelProps) {
  const messages = getMessages();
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
      {status && (
        <button type="button" className={styles.remove} onClick={onRemove}>
          {messages.map.remove}
        </button>
      )}
    </section>
  );
}
