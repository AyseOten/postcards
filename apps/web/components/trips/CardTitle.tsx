import type { ReactNode } from 'react';
import styles from './CardTitle.module.css';

export type CardIcon = 'checklist' | 'payments' | 'weather' | 'bookings' | 'documents';

const PATHS: Record<CardIcon, string> = {
  checklist: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  payments: 'M3 7h18v10H3zM3 10h18M7 14h3',
  weather:
    'M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  bookings:
    'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 6v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-6zM10 5v14',
  documents: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
};

/**
 * A trip card's title as in the 2026-12-10 web design: a small icon square, the title (the
 * card's own <h2>) and an optional line under it.
 */
export function CardTitle({
  icon,
  sub,
  children,
}: {
  icon: CardIcon;
  sub?: ReactNode;
  children: ReactNode;
}) {
  return (
    <span className={styles.wrap}>
      <span className={styles.icon} data-icon={icon} aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path d={PATHS[icon]} />
        </svg>
      </span>
      <span className={styles.text}>
        {children}
        {sub && <span className={styles.sub}>{sub}</span>}
      </span>
    </span>
  );
}
