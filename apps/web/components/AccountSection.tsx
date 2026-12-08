'use client';

import { useEffect, useState } from 'react';
import type { Account, AccountRepository, SignInProvider } from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../lib/analytics';
import { accountRepository } from '../lib/repositories';
import { useMessages } from './I18nProvider';
import styles from './AccountSection.module.css';

/**
 * "Hesap" in the Passport (Phase 4 spec §5.2): sign in with Google or Apple, or sign out. The
 * account is optional (ADR 0026), so the card says so and never blocks anything. Hidden in
 * guest-only builds and until the session is read, so the server and the first render agree.
 */
export function AccountSection({ repository }: { repository?: AccountRepository }) {
  const messages = useMessages();
  const [repo] = useState(() => repository ?? accountRepository());
  const [state, setState] = useState<{ ready: boolean; account: Account | null }>({
    ready: false,
    account: null,
  });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!repo.available) return;
    let active = true;
    void repo.current().then((account) => active && setState({ ready: true, account }));
    const stop = repo.subscribe((account) => active && setState({ ready: true, account }));
    return () => {
      active = false;
      stop();
    };
  }, [repo]);

  if (!repo.available || !state.ready) return null;

  async function signIn(provider: SignInProvider) {
    setBusy(true);
    setFailed(false);
    track({ name: 'sign_in_started', provider });
    try {
      // Leaves for the provider and comes back to this page.
      await repo.signIn(provider, window.location.href);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      await repo.signOut();
      track({ name: 'signed_out' });
    } finally {
      setBusy(false);
    }
  }

  const { account } = state;
  return (
    <section className={styles.card} aria-labelledby="account-title">
      <h2 id="account-title" className={styles.title}>
        {messages.account.title}
      </h2>
      {account ? (
        <>
          <p className={styles.who}>
            {account.email
              ? format(messages.account.signedInAs, { email: account.email })
              : messages.account.signedIn}
          </p>
          <p className={styles.note}>{messages.account.syncSoon}</p>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.secondary}
              disabled={busy}
              onClick={() => void signOut()}
            >
              {messages.account.signOut}
            </button>
          </div>
          <p className={styles.note}>{messages.account.signOutNote}</p>
        </>
      ) : (
        <>
          <p className={styles.note}>{messages.account.intro}</p>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.provider}
              disabled={busy}
              onClick={() => void signIn('google')}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M21 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h5a4.3 4.3 0 0 1-1.9 2.8v2.3h3A9 9 0 0 0 21 12.2Z" />
                <path d="M12 21a8.9 8.9 0 0 0 6.1-2.2l-3-2.3a5.6 5.6 0 0 1-8.3-2.9H3.7v2.4A9 9 0 0 0 12 21Z" />
                <path d="M6.8 13.6a5.4 5.4 0 0 1 0-3.5V7.7H3.7a9 9 0 0 0 0 8.1l3.1-2.2Z" />
                <path d="M12 6.6c1.3 0 2.5.5 3.4 1.3l2.6-2.6A9 9 0 0 0 3.7 7.7l3.1 2.4A5.4 5.4 0 0 1 12 6.6Z" />
              </svg>
              {messages.account.google}
            </button>
            <button
              type="button"
              className={styles.provider}
              disabled={busy}
              onClick={() => void signIn('apple')}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M16.4 12.6c0-2.4 2-3.5 2-3.6a4.3 4.3 0 0 0-3.4-1.8c-1.4-.2-2.8.8-3.5.8s-1.8-.8-3-.8a4.5 4.5 0 0 0-3.8 2.3c-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2-1.1 2.8-2.3a9.8 9.8 0 0 0 1.3-2.6 3.9 3.9 0 0 1-2.5-3.6ZM14.1 5.5A4 4 0 0 0 15 2.6a4.1 4.1 0 0 0-2.7 1.4 3.8 3.8 0 0 0-1 2.8 3.4 3.4 0 0 0 2.8-1.3Z" />
              </svg>
              {messages.account.apple}
            </button>
          </div>
          {failed && (
            <p className={styles.error} role="alert">
              {messages.account.failed}
            </p>
          )}
        </>
      )}
    </section>
  );
}
