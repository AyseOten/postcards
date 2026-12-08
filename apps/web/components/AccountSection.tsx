'use client';

import { useEffect, useState } from 'react';
import {
  clearLocalData,
  exportAccount,
  hasUploaded,
  uploadGuestData,
  type Account,
  type AccountRepository,
  type SignInProvider,
  type UploadSummary,
} from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../lib/analytics';
import { accountRepository, accountTables, localStores } from '../lib/repositories';
import { useMessages } from './I18nProvider';
import styles from './AccountSection.module.css';

/**
 * "Hesap" in the Passport (Phase 4 spec §5.2): sign in with Google or Apple, or sign out. The
 * account is optional (ADR 0026), so the card says so and never blocks anything. Hidden in
 * guest-only builds and until the session is read, so the server and the first render agree.
 */
/** Uploads this device's data to the signed-in account (Phase 4 spec §5.2). */
async function uploadToAccount(userId: string): Promise<UploadSummary> {
  const tables = accountTables();
  if (!tables) throw new Error('no backend');
  return uploadGuestData(userId, localStores, tables);
}

/** "Verilerimi indir": the account's data as a JSON file (Phase 4 spec §5.2). */
async function downloadAccountData(): Promise<void> {
  const tables = accountTables();
  if (!tables) throw new Error('no backend');
  const file = await exportAccount(tables);
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `postcards-${file.exportedAt.slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

type Upload =
  | { state: 'idle' }
  | { state: 'running' }
  | { state: 'done'; summary: UploadSummary }
  | { state: 'failed' };

export function AccountSection({
  repository,
  upload = uploadToAccount,
  uploaded = hasUploaded,
  download = downloadAccountData,
  clearLocal = () => clearLocalData(localStores),
}: {
  repository?: AccountRepository;
  /** For tests: the first sign-in upload and the "already uploaded" check. */
  upload?: (userId: string) => Promise<UploadSummary>;
  uploaded?: (userId: string) => boolean;
  /** For tests: the export download and clearing this device's data. */
  download?: () => Promise<void>;
  clearLocal?: () => Promise<void>;
}) {
  const messages = useMessages();
  const [repo] = useState(() => repository ?? accountRepository());
  const [state, setState] = useState<{ ready: boolean; account: Account | null }>({
    ready: false,
    account: null,
  });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState<string>();
  const [removing, setRemoving] = useState<'warn' | 'confirm'>();
  const [keepLocal, setKeepLocal] = useState(true);
  const [sent, setSent] = useState<Upload & { key?: string }>({ state: 'idle' });
  const userId = state.account?.id;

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

  // The first sign-in on this device uploads its data once (ADR 0026); a failure can be retried.
  // The effect runs only when the user or the attempt changes, never because of a re-render.
  const [attempt, setAttempt] = useState(0);
  // Taken once per mount: these are fixed for the component's life (props only in tests).
  const [calls] = useState(() => ({ upload, uploaded }));
  const key = userId ? `${userId}:${attempt}` : undefined;
  const needsUpload = Boolean(userId && !calls.uploaded(userId));
  useEffect(() => {
    if (!userId || !key || calls.uploaded(userId)) return;
    let active = true;
    calls.upload(userId).then(
      (summary) => active && setSent({ key, state: 'done', summary }),
      () => active && setSent({ key, state: 'failed' }),
    );
    return () => {
      active = false;
    };
  }, [userId, key, calls]);
  const progress: Upload =
    sent.state !== 'idle' && sent.key === key
      ? sent
      : needsUpload
        ? { state: 'running' }
        : { state: 'idle' };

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

  async function exportData() {
    setBusy(true);
    setNotice(undefined);
    try {
      await download();
    } catch {
      setNotice(messages.account.exportFailed);
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount() {
    setBusy(true);
    setNotice(undefined);
    try {
      await repo.deleteAccount();
      if (!keepLocal) await clearLocal();
      track({ name: 'account_deleted' });
      setRemoving(undefined);
      setNotice(messages.account.deleted);
    } catch {
      setNotice(messages.account.deleteFailed);
    } finally {
      setBusy(false);
    }
  }

  const { account } = state;
  return (
    <section id="account" className={styles.card} aria-labelledby="account-title">
      <h2 id="account-title" className={styles.title}>
        {messages.account.title}
      </h2>
      {notice && (
        <p className={styles.status} role="status">
          {notice}
        </p>
      )}
      {account ? (
        <>
          <p className={styles.who}>
            {account.email
              ? format(messages.account.signedInAs, { email: account.email })
              : messages.account.signedIn}
          </p>
          <UploadStatus
            upload={progress}
            already={progress.state === 'idle'}
            onRetry={() => setAttempt((n) => n + 1)}
          />
          <p className={styles.note}>{messages.account.syncSoon}</p>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.secondary}
              disabled={busy}
              onClick={() => void exportData()}
            >
              {messages.account.exportData}
            </button>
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
          {!removing && (
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.danger}
                disabled={busy}
                onClick={() => setRemoving('warn')}
              >
                {messages.account.deleteAccount}
              </button>
            </div>
          )}
          {removing && (
            <div
              className={styles.confirm}
              role="group"
              aria-label={messages.account.deleteAccount}
            >
              {removing === 'warn' ? (
                <>
                  <p>{messages.account.deleteWarning}</p>
                  <label className={styles.check}>
                    <input
                      type="checkbox"
                      checked={keepLocal}
                      onChange={(event) => setKeepLocal(event.target.checked)}
                    />
                    {messages.account.deleteKeepLocal}
                  </label>
                </>
              ) : (
                <p>
                  <strong>{messages.account.deleteConfirm}</strong>
                </p>
              )}
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.secondary}
                  disabled={busy}
                  onClick={() => setRemoving(undefined)}
                >
                  {messages.account.deleteCancel}
                </button>
                <button
                  type="button"
                  className={styles.danger}
                  disabled={busy}
                  onClick={() =>
                    removing === 'warn' ? setRemoving('confirm') : void deleteAccount()
                  }
                >
                  {removing === 'warn'
                    ? messages.account.deleteContinue
                    : messages.account.deleteFinal}
                </button>
              </div>
            </div>
          )}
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

function UploadStatus({
  upload,
  already,
  onRetry,
}: {
  upload: Upload;
  already: boolean;
  onRetry: () => void;
}) {
  const messages = useMessages();
  if (already) return <p className={styles.status}>{messages.account.upToDate}</p>;
  if (upload.state === 'running') {
    return (
      <p className={styles.status} role="status">
        {messages.account.uploading}
      </p>
    );
  }
  if (upload.state === 'failed') {
    return (
      <div className={styles.status} role="alert">
        <p className={styles.error}>{messages.account.uploadFailed}</p>
        <button type="button" className={styles.secondary} onClick={onRetry}>
          {messages.account.retry}
        </button>
      </div>
    );
  }
  if (upload.state === 'done') {
    const { uploaded, received } = upload.summary;
    return (
      <div className={styles.status} role="status">
        <p>{format(messages.account.uploaded, uploaded)}</p>
        {received > 0 && (
          <p>
            {format(messages.account.received, { count: received })}{' '}
            <button type="button" className={styles.link} onClick={() => window.location.reload()}>
              {messages.account.reload}
            </button>
          </p>
        )}
      </div>
    );
  }
  return null;
}
