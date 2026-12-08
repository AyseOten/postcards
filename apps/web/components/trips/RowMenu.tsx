'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import styles from './Trips.module.css';

export interface RowMenuItem {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  /** Removing something: red, after a divider. */
  danger?: boolean;
  icon?: ReactNode;
}

/**
 * The "⋯" button of a trip, a stop, a flight or an expense (2026-12-08 design): the actions open
 * in a small floating list instead of a row of buttons. A disclosure, not an ARIA menu: plain
 * buttons in tab order. Escape or a tap outside closes it, and focus returns to the "⋯".
 */
export function RowMenu({
  label,
  items,
  tone = 'plain',
}: {
  label: string;
  items: readonly RowMenuItem[];
  /** "tinted": a filled square, for the trip header; "plain": a quiet icon, for rows. */
  tone?: 'plain' | 'tinted';
}) {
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

  const plain = items.filter((item) => !item.danger);
  const danger = items.filter((item) => item.danger);
  const button = (item: RowMenuItem) => (
    <button
      key={item.label}
      type="button"
      className={styles.popoverItem}
      disabled={item.disabled}
      data-danger={item.danger || undefined}
      onClick={() => {
        setOpen(false);
        item.onSelect();
      }}
    >
      {item.icon}
      {item.label}
    </button>
  );

  return (
    <div ref={root} className={styles.rowMenu}>
      <button
        ref={trigger}
        type="button"
        className={styles.menuButton}
        data-tone={tone}
        aria-expanded={open}
        aria-controls={id}
        aria-label={label}
        onClick={() => setOpen((v) => !v)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="5" cy="12" r="1.6" />
          <circle cx="12" cy="12" r="1.6" />
          <circle cx="19" cy="12" r="1.6" />
        </svg>
      </button>
      {open && (
        <div id={id} className={styles.popover}>
          {plain.map(button)}
          {plain.length > 0 && danger.length > 0 && (
            <hr className={styles.popoverDivider} aria-hidden="true" />
          )}
          {danger.map(button)}
        </div>
      )}
    </div>
  );
}
