'use client';

import { useEffect, useRef } from 'react';
import { useMessages } from './I18nProvider';
import styles from './DeleteAccountDialog.module.css';

/**
 * "Hesabımı sil" (2026-12-09): a modal in two steps, as the product owner asked. A native
 * <dialog>, so focus moves into it, Escape closes it and the page behind is inert. Deleting
 * cannot be undone, so the last button is the only red one and Vazgeç is always there.
 */
export function DeleteAccountDialog({
  step,
  busy,
  keepLocal,
  onKeepLocal,
  onContinue,
  onDelete,
  onClose,
}: {
  /** undefined = closed */
  step: 'warn' | 'confirm' | undefined;
  busy: boolean;
  keepLocal: boolean;
  onKeepLocal: (keep: boolean) => void;
  onContinue: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const messages = useMessages();
  const t = messages.account;
  const dialog = useRef<HTMLDialogElement>(null);
  const open = step !== undefined;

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
      aria-labelledby="delete-account-title"
      aria-describedby="delete-account-text"
      onClose={() => !busy && onClose()}
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
      onClick={(event) => {
        if (event.target === dialog.current && !busy) onClose();
      }}
    >
      {open && (
        <div className={styles.panel}>
          <span className={styles.badge} aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M12 3.5 21.5 20h-19z" />
              <path d="M12 10v4.5M12 17.25h.01" />
            </svg>
          </span>
          <h2 id="delete-account-title" className={styles.title}>
            {t.deleteAccount}
          </h2>
          {step === 'warn' ? (
            <>
              <p id="delete-account-text" className={styles.text}>
                {t.deleteWarning}
              </p>
              <label className={styles.check}>
                <input
                  type="checkbox"
                  checked={keepLocal}
                  onChange={(event) => onKeepLocal(event.target.checked)}
                />
                {t.deleteKeepLocal}
              </label>
            </>
          ) : (
            <p id="delete-account-text" className={styles.text}>
              <strong>{t.deleteConfirm}</strong>
            </p>
          )}
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.secondary}
              disabled={busy}
              onClick={onClose}
              autoFocus
            >
              {t.deleteCancel}
            </button>
            <button
              type="button"
              className={step === 'warn' ? styles.next : styles.danger}
              disabled={busy}
              onClick={step === 'warn' ? onContinue : onDelete}
            >
              {step === 'warn' ? t.deleteContinue : t.deleteFinal}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
