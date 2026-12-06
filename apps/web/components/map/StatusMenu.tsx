'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MARK_STATUSES, type MarkStatus } from '@postcards/core';
import { useMessages } from '../I18nProvider';
import { StatusIcon } from './StatusIcon';
import styles from './StatusMenu.module.css';

export interface MenuAnchor {
  /** Viewport coordinates of the tap, click or the element that opened the menu. */
  x: number;
  y: number;
}

interface StatusMenuProps {
  placeName: string;
  status: MarkStatus | undefined;
  anchor: MenuAnchor;
  /** Tapping the selected status removes the mark (SPEC.md §5.1). */
  onChoose: (status: MarkStatus) => void;
  onClose: () => void;
  /** Opens the country detail; shown only for marked places (SPEC.md §5.2). */
  onDetail?: () => void;
  /** The country's own page with ratings and lists (Phase 2 spec §5.1), for any country. */
  pageHref?: string;
}

const GAP = 14;
const EDGE = 8;

/**
 * The small status menu next to the finger or pointer (SPEC.md §5.1): ✓ Gittim · ⌂ Yaşadım ·
 * ☆ İstiyorum. Opens above the point, flips below near the top edge, stays on screen.
 * Escape or a tap outside closes it.
 */
export function StatusMenu({
  placeName,
  status,
  anchor,
  onChoose,
  onClose,
  onDetail,
  pageHref,
}: StatusMenuProps) {
  const messages = useMessages();
  const menu = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number; below: boolean }>();
  const label = {
    visited: messages.status.visited,
    lived: messages.status.lived,
    wishlist: messages.status.wishlistShort,
  };

  useLayoutEffect(() => {
    const element = menu.current;
    if (!element) return;
    const { width, height } = element.getBoundingClientRect();
    const x = Number.isFinite(anchor.x) ? anchor.x : window.innerWidth / 2;
    const y = Number.isFinite(anchor.y) ? anchor.y : window.innerHeight / 2;
    const below = y - GAP - height < EDGE;
    const top = below ? y + GAP : y - GAP - height;
    const left = Math.min(
      Math.max(EDGE, x - width / 2),
      Math.max(EDGE, window.innerWidth - width - EDGE),
    );
    setPosition({ left, top, below });
  }, [anchor.x, anchor.y]);

  useEffect(() => {
    const element = menu.current;
    (
      element?.querySelector<HTMLButtonElement>('[aria-pressed="true"]') ??
      element?.querySelector<HTMLButtonElement>('button')
    )?.focus();
    const previous = document.activeElement as HTMLElement | null;

    function onPointerDown(event: PointerEvent) {
      if (element && !element.contains(event.target as Node)) onClose();
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    // Wait a tick so the tap that opened the menu does not close it.
    const timer = setTimeout(() => document.addEventListener('pointerdown', onPointerDown), 0);
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      ref={menu}
      role="dialog"
      aria-label={placeName}
      className={styles.menu}
      data-below={position?.below || undefined}
      style={position ? { left: position.left, top: position.top } : { visibility: 'hidden' }}
    >
      <p className={styles.title}>{placeName}</p>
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
            <span className={styles.stamp}>
              <StatusIcon status={option} />
            </span>
            {label[option]}
          </button>
        ))}
      </div>
      {((onDetail && status) || pageHref) && (
        <div className={styles.links}>
          {onDetail && status && (
            <button type="button" className={styles.detail} onClick={onDetail}>
              {messages.detail.open}
              <span className={styles.arrow} aria-hidden="true" />
            </button>
          )}
          {pageHref && (
            <Link href={pageHref} className={styles.detail}>
              {messages.countryPage.open}
              <span className={styles.arrow} aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
