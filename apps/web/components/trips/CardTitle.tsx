import type { ReactNode } from 'react';
import { CARD_ICON_PATHS, type CardIconKey } from '@postcards/tokens';
import styles from './CardTitle.module.css';

export type CardIcon = CardIconKey;

const PATHS = CARD_ICON_PATHS;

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
