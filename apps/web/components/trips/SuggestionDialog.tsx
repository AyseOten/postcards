'use client';

import { useEffect, useRef } from 'react';
import { format } from '@postcards/i18n';
import { useMessages } from '../I18nProvider';
import styles from '../DeleteAccountDialog.module.css';
import own from './SuggestionDialog.module.css';

/**
 * A suggested country on Seyahatler (ADR 0032, revised 2026-12-10): it becomes a real trip only
 * when the user adds dates or a memory. A native <dialog>; "Vazgeç" has the focus first.
 */
export function SuggestionDialog({
  country,
  onDates,
  onMemory,
  onClose,
}: {
  /** The country's name; undefined = closed. */
  country: string | undefined;
  onDates: () => void;
  onMemory: () => void;
  onClose: () => void;
}) {
  const messages = useMessages();
  const dialog = useRef<HTMLDialogElement>(null);
  const open = country !== undefined;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      // jsdom has no showModal; fall back to the open attribute there.
      if (typeof element.showModal === 'function') element.showModal();
      else element.setAttribute('open', '');
    }
    if (!open && element.open) {
      if (typeof element.close === 'function') element.close();
      else element.removeAttribute('open');
    }
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="suggestion-title"
      aria-describedby="suggestion-text"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      {open && (
        <div className={styles.panel}>
          <h2 id="suggestion-title" className={styles.title}>
            {country}
          </h2>
          <p id="suggestion-text" className={styles.text}>
            {format(messages.trips.suggestionText, { country })}
          </p>
          <div className={own.choices}>
            <button type="button" className={styles.next} onClick={onDates}>
              {messages.trips.suggestionDates}
            </button>
            <button type="button" className={styles.secondary} onClick={onMemory}>
              {messages.memories.add}
            </button>
          </div>
          {/* Still the first focus: closing is the safe default. */}
          <button type="button" className={own.cancel} onClick={onClose} autoFocus>
            {messages.trips.cancel}
          </button>
        </div>
      )}
    </dialog>
  );
}
