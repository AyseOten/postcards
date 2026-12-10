import type { ListKind } from '@postcards/core';
import styles from './KindIcon.module.css';

/**
 * The list kinds' icons (2026-12-10 design): a museum, a fork and knife, a shopping bag, and a
 * route for route ideas, on a pastel circle. Decorative; the kind's name is always beside it.
 */
const PATHS: Record<ListKind, string> = {
  see: 'M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M2 10h20L12 3z',
  eat: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-3 4-3 7h3v11',
  buy: 'M6 8h12l-1 13H7zM9 8V6a3 3 0 0 1 6 0v2',
  route:
    'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6',
};

export function KindIcon({ kind }: { kind: ListKind }) {
  return (
    <span className={styles.icon} data-kind={kind} aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false">
        <path d={PATHS[kind]} />
      </svg>
    </span>
  );
}
