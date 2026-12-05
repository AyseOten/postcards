'use client';

import type { MarkStatus } from '@postcards/core';
import styles from './MarkStamp.module.css';
import { StatusIcon } from './StatusIcon';

interface MarkStampProps {
  /** Position inside the map box, in pixels. */
  x: number;
  y: number;
  status: MarkStatus;
  onDone: () => void;
}

/**
 * A postmark pressed where the map was tapped (SPEC.md §5.1): it lands, holds and fades.
 * Decorative; the toast announces the change. Not shown with reduced motion.
 */
export function MarkStamp({ x, y, status, onDone }: MarkStampProps) {
  return (
    <span
      className={styles.stamp}
      data-status={status}
      style={{ insetInlineStart: x, insetBlockStart: y }}
      aria-hidden="true"
      onAnimationEnd={onDone}
    >
      <StatusIcon status={status} />
    </span>
  );
}
