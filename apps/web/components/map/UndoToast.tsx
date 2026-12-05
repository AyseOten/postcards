'use client';

import { useEffect, useState } from 'react';
import { useMessages } from '../I18nProvider';
import styles from './UndoToast.module.css';

export const UNDO_DURATION_MS = 5000;

interface UndoToastProps {
  /** What just happened, e.g. "Japonya · Gittim". */
  text: string;
  onUndo: () => void;
  /** "Değiştir": opens the status menu at the button (SPEC.md §5.1). */
  onChange?: (anchor: { x: number; y: number }) => void;
  onDismiss: () => void;
}

/**
 * "Japonya · Gittim  [Geri al]" for 5 seconds after every change (SPEC.md §5.1). The timer pauses
 * while the pointer or keyboard focus is on the toast, so nobody is rushed (WCAG 2.2.1).
 */
export function UndoToast({ text, onUndo, onDismiss, onChange }: UndoToastProps) {
  const messages = useMessages();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(onDismiss, UNDO_DURATION_MS);
    return () => clearTimeout(timer);
  }, [paused, text, onDismiss]);

  return (
    <div
      className={styles.toast}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className={styles.text}>{text}</span>
      {onChange && (
        <button
          type="button"
          className={styles.change}
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            onChange({ x: rect.left + rect.width / 2, y: rect.top });
          }}
        >
          {messages.map.change}
        </button>
      )}
      <button type="button" className={styles.undo} onClick={onUndo}>
        {messages.map.undo}
      </button>
    </div>
  );
}
