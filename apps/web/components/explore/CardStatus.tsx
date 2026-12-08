'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { MARK_STATUSES, type MarkStatus } from '@postcards/core';
import { format } from '@postcards/i18n';
import { useMessages } from '../I18nProvider';
import { StatusIcon } from '../map/StatusIcon';
import styles from './ExploreView.module.css';

/**
 * The status on a country card (2026-12-08 design): a pill with the status, or a round "+" when
 * the country is not marked. A tap opens the three statuses; choosing the current one removes it,
 * as on the map. A disclosure with plain buttons; Escape or a tap outside closes it.
 */
export function CardStatus({
  country,
  status,
  onChoose,
}: {
  country: string;
  status?: MarkStatus;
  onChoose: (status: MarkStatus) => void;
}) {
  const messages = useMessages();
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div ref={root} className={styles.status}>
      <button
        ref={trigger}
        type="button"
        className={styles.statusPill}
        data-status={status ?? 'none'}
        aria-expanded={open}
        aria-controls={id}
        aria-label={
          status
            ? format(messages.explore.changeMark, { country, status: messages.status[status] })
            : format(messages.explore.markCountry, { country })
        }
        onClick={() => setOpen((v) => !v)}
      >
        {status ? (
          <>
            <StatusIcon status={status} />
            <span aria-hidden="true">{messages.status[status]}</span>
          </>
        ) : (
          <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M8 3.5v9M3.5 8h9" />
          </svg>
        )}
      </button>
      {open && (
        <div id={id} className={styles.statusMenu}>
          {MARK_STATUSES.map((option) => (
            <button
              key={option}
              type="button"
              className={styles.statusOption}
              data-status={option}
              aria-pressed={status === option}
              onClick={() => {
                setOpen(false);
                onChoose(option);
              }}
            >
              <StatusIcon status={option} />
              {messages.status[option]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
