import styles from './LoadingMark.module.css';

export type LoadingKind = 'plane' | 'globe' | 'stamp';

interface LoadingMarkProps {
  kind: LoadingKind;
  /** Read by screen readers; shown under the animation when `visibleLabel` is set. */
  label: string;
  visibleLabel?: boolean;
  /**
   * Appears only after this many ms, so a quick load shows nothing at all (SPEC.md §5.10:
   * loading animations never hide slowness, and never flash on a fast load).
   */
  delay?: number;
}

/**
 * Shaped loading animations instead of a spinner (SPEC.md §5.10): a plane flying a dashed route,
 * a turning globe, a stamp being pressed. CSS and SVG only. With reduced motion they stand still.
 * A server component, so it can be used in loading.tsx.
 */
export function LoadingMark({ kind, label, visibleLabel = false, delay = 0 }: LoadingMarkProps) {
  return (
    <span
      className={styles.loading}
      data-kind={kind}
      role="status"
      style={{ animationDelay: `${delay}ms` }}
    >
      {kind === 'plane' && (
        <svg className={styles.art} viewBox="0 0 120 48" aria-hidden="true" focusable="false">
          <path className={styles.route} d="M8 40 C 36 6, 84 6, 112 32" />
          <circle className={styles.pin} cx="8" cy="40" r="3.5" />
          <circle className={styles.pin} cx="112" cy="32" r="3.5" />
          <g className={styles.plane}>
            <path d="M-7 0 L7 0 M1 -5 L4 0 L1 5 M-5 -3 L-3 0 L-5 3" />
          </g>
        </svg>
      )}
      {kind === 'globe' && (
        <svg className={styles.art} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <circle className={styles.sphere} cx="24" cy="24" r="20" />
          <ellipse className={styles.parallel} cx="24" cy="17" rx="18" ry="3" />
          <ellipse className={styles.parallel} cx="24" cy="31" rx="18" ry="3" />
          <ellipse className={styles.meridian} cx="24" cy="24" rx="20" ry="20" />
          <ellipse className={styles.meridian} data-late cx="24" cy="24" rx="20" ry="20" />
        </svg>
      )}
      {kind === 'stamp' && <span className={styles.stamp} aria-hidden="true" />}
      <span className={visibleLabel ? styles.label : 'visually-hidden'}>{label}</span>
    </span>
  );
}
