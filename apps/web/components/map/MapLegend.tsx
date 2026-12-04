import { MARK_STATUSES, type CountryMark } from '@postcards/core';
import { getMessages } from '@postcards/i18n';
import styles from './MapLegend.module.css';

/** Status colors with counts (SPEC.md §5.1). Uses the short wishlist label (ADR 0003). */
export function MapLegend({ marks }: { marks: readonly CountryMark[] }) {
  const messages = getMessages();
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
          <span className={styles.count}>{marks.filter((m) => m.status === status).length}</span>
        </li>
      ))}
    </ul>
  );
}
