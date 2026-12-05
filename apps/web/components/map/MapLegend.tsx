import { MARK_STATUSES } from '@postcards/core';
import styles from './MapLegend.module.css';
import { useMessages } from '../I18nProvider';

/** Status colors (SPEC.md §5.1). Counts live in the list filters. Short wishlist label (ADR 0003). */
export function MapLegend() {
  const messages = useMessages();
  const label = {
    visited: messages.status.visited,
    lived: messages.status.lived,
    wishlist: messages.status.wishlistShort,
  };

  return (
    <ul className={styles.legend} aria-label={messages.map.legend}>
      {MARK_STATUSES.map((status) => (
        <li key={status} className={styles.item} data-status={status}>
          <span className={styles.swatch} aria-hidden="true" />
          <span>{label[status]}</span>
        </li>
      ))}
    </ul>
  );
}
