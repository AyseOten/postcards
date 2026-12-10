import { MARK_STATUSES, type MarkStatus } from '@postcards/core';
import styles from './MapLegend.module.css';
import { useMessages } from '../I18nProvider';

/** Status colors (SPEC.md §5.1). Counts live in the list filters. Short wishlist label (ADR 0003). */
export function MapLegend({
  beenOnly = false,
  only,
}: {
  beenOnly?: boolean;
  /** The list's status filter: only that status is on the map. */
  only?: MarkStatus;
}) {
  const messages = useMessages();
  const label = {
    visited: messages.status.visited,
    lived: messages.status.lived,
    wishlist: messages.status.wishlistShort,
  };

  // "Sadece gördüklerim": one color for everywhere been to.
  if (beenOnly) {
    return (
      <ul className={styles.legend} aria-label={messages.map.legend}>
        <li className={styles.item} data-status="visited">
          <span className={styles.swatch} aria-hidden="true" />
          <span>{messages.map.beenLegend}</span>
        </li>
      </ul>
    );
  }

  return (
    <ul className={styles.legend} aria-label={messages.map.legend}>
      {MARK_STATUSES.filter((status) => !only || status === only).map((status) => (
        <li key={status} className={styles.item} data-status={status}>
          <span className={styles.swatch} aria-hidden="true" />
          <span>{label[status]}</span>
        </li>
      ))}
    </ul>
  );
}
