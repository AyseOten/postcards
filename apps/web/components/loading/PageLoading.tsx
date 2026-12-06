'use client';

import { useMessages } from '../I18nProvider';
import { LoadingMark } from './LoadingMark';
import styles from './PageLoading.module.css';

/** Between pages: a plane on its route, only if the next page takes a moment (SPEC.md §5.10). */
export function PageLoading() {
  const messages = useMessages();
  return (
    <div className={styles.page}>
      <LoadingMark kind="plane" label={messages.loading.page} visibleLabel delay={300} />
    </div>
  );
}

/** While the globe's data loads (ADR 0017): a turning globe. */
export function GlobeLoading() {
  const messages = useMessages();
  return (
    <span className={styles.globe}>
      <LoadingMark kind="globe" label={messages.loading.globe} delay={150} />
    </span>
  );
}
