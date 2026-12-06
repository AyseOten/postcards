import type { Messages } from '@postcards/i18n';
import type { TabId } from '../../lib/tabs';
import styles from './ComingSoon.module.css';
import { TabIcon } from './TabIcon';

/** Tabs that are not built yet. */
type SoonTab = Exclude<TabId, 'map' | 'passport' | 'friends' | 'explore'>;

/** A friendly placeholder for a tab that is not built yet (SPEC.md §5.13). */
export function ComingSoon({ tab, messages }: { tab: SoonTab; messages: Messages }) {
  return (
    <section className={styles.soon} aria-labelledby={`soon-${tab}`}>
      {/* A postmark-style circle around the tab icon: decorative. */}
      <div className={styles.stamp} aria-hidden="true">
        <TabIcon tab={tab} size="2.25rem" />
      </div>
      <h1 id={`soon-${tab}`} className={styles.title}>
        {messages.nav[tab]}
      </h1>
      <p className={styles.badge}>{messages.comingSoon.badge}</p>
      <p className={styles.text}>{messages.comingSoon[tab]}</p>
    </section>
  );
}
