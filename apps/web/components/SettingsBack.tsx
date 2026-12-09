'use client';

import { useRouter } from 'next/navigation';
import { useMessages } from './I18nProvider';
import styles from './SettingsBack.module.css';

/** "Geri" on phones (Stitch mobile design): back to the page the gear was tapped on. */
export function SettingsBack({ fallback }: { fallback: string }) {
  const messages = useMessages();
  const router = useRouter();
  return (
    <button
      type="button"
      className={styles.back}
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M15 5l-7 7 7 7" />
      </svg>
      {messages.settings.back}
    </button>
  );
}
