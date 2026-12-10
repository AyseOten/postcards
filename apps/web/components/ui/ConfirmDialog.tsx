'use client';

import { useEffect, useRef } from 'react';
import styles from '../DeleteAccountDialog.module.css';

/**
 * A modal question before something that takes more with it than the user may expect (2026-12-10:
 * deleting a trip deletes the memories written in it). A native <dialog>: focus moves in,
 * Escape and a tap outside close it, and "Vazgeç" has the focus first. Undo still follows.
 */
export function ConfirmDialog({
  open,
  title,
  text,
  confirm,
  cancel,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  text: string;
  confirm: string;
  cancel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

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
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      {open && (
        <div className={styles.panel}>
          <h2 id="confirm-title" className={styles.title}>
            {title}
          </h2>
          <p id="confirm-text" className={styles.text}>
            {text}
          </p>
          <div className={styles.actions}>
            <button type="button" className={styles.secondary} onClick={onClose} autoFocus>
              {cancel}
            </button>
            <button type="button" className={styles.danger} onClick={onConfirm}>
              {confirm}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
