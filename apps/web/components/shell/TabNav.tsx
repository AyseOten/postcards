'use client';

import { useNavHistory } from '../../lib/nav-history';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { TABS, tabFromPath, tabHref } from '../../lib/tabs';
import { useLocale, useMessages } from '../I18nProvider';
import { TabIcon } from './TabIcon';
import styles from './TabNav.module.css';

/**
 * The five tabs (SPEC.md §5.13). One component for every width: a bar at the bottom on narrow
 * screens, a row in the header on wide screens (CSS only, no device checks).
 */
export function TabNav() {
  // The shell's one client part: it also counts page changes for in-app "back" links.
  useNavHistory();
  const messages = useMessages();
  const locale = useLocale();
  const active = tabFromPath(usePathname() ?? `/${locale}`);

  return (
    <nav className={styles.nav} aria-label={messages.nav.label}>
      <ul className={styles.list}>
        {TABS.map(({ id }) => (
          <li key={id}>
            <Link
              className={styles.link}
              href={tabHref(locale, id)}
              aria-current={id === active ? 'page' : undefined}
            >
              <TabIcon tab={id} />
              <span>{messages.nav[id]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
