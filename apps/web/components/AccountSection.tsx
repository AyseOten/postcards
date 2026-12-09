'use client';

import { useEffect, useState, type ReactNode } from 'react';
import {
  clearLocalData,
  exportAccount,
  exportLocal,
  hasUploaded,
  type Account,
  type AccountRepository,
  type SignInProvider,
  type UploadSummary,
} from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../lib/analytics';
import { accountRepository, accountTables, localStores } from '../lib/repositories';
import { useLocale, useMessages } from './I18nProvider';
import { DeleteAccountDialog } from './DeleteAccountDialog';
import { useSync } from './SyncProvider';
import { uploadToAccount } from '../lib/first-upload';
import { SignInDialog } from './SignInDialog';
import styles from './AccountSection.module.css';

/**
 * "Hesap" in the Passport (Phase 4 spec §5.2): sign in with Google or Apple, or sign out. The
 * account is optional (ADR 0026), so the card says so and never blocks anything. Hidden in
 * guest-only builds and until the session is read, so the server and the first render agree.
 */

/** Saves a JSON file on the device. */
function saveJson(file: { exportedAt: string }): void {
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `postcards-${file.exportedAt.slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** "Verilerimi indir": the account's data as a JSON file (Phase 4 spec §5.2). */
async function downloadAccountData(): Promise<void> {
  const tables = accountTables();
  if (!tables) throw new Error('no backend');
  saveJson(await exportAccount(tables));
}

/** "Verilerimi indir" without an account: this device's data (2026-12-09). */
async function downloadLocalData(): Promise<void> {
  saveJson(await exportLocal(localStores));
}

type Upload =
  | { state: 'idle' }
  | { state: 'running' }
  | { state: 'done'; summary: UploadSummary }
  | { state: 'failed' };

/** Accounts exist where the Supabase keys are set (Phase 4); inlined at build time. */
const HAS_ACCOUNTS = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

export function AccountSection({
  repository,
  upload = uploadToAccount,
  uploaded = hasUploaded,
  download = downloadAccountData,
  clearLocal = () => clearLocalData(localStores),
  embedded = false,
  downloadLocal = downloadLocalData,
  children,
}: {
  repository?: AccountRepository;
  /**
   * Inside the "Hesap ve ayarlar" card (2026-12-08 design): no card or heading of its own, and the
   * sign-in buttons wait behind one "Google / Apple ile yedekle".
   */
  embedded?: boolean;
  /**
   * The settings rows (Dil, Ana para birimi) inside the card: under the account when signed out,
   * between the account and its actions when signed in (2026-12-09).
   */
  children?: ReactNode;
  /** For tests: the guest's export. */
  downloadLocal?: () => Promise<void>;
  /** For tests: the first sign-in upload and the "already uploaded" check. */
  upload?: (userId: string) => Promise<UploadSummary>;
  uploaded?: (userId: string) => boolean;
  /** For tests: the export download and clearing this device's data. */
  download?: () => Promise<void>;
  clearLocal?: () => Promise<void>;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const sync = useSync();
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
  const [choosing, setChoosing] = useState(false);
  const [dialog, setDialog] = useState(false);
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
  const startSync = sync.syncNow;
  const key = userId ? `${userId}:${attempt}` : undefined;
  const needsUpload = Boolean(userId && !calls.uploaded(userId));
  useEffect(() => {
    if (!userId || !key || calls.uploaded(userId)) return;
    let active = true;
    calls.upload(userId).then(
      (summary) => {
        if (!active) return;
        setSent({ key, state: 'done', summary });
        // The device's data is in the account: keep it in step from now on (ADR 0034).
        startSync();
      },
      () => active && setSent({ key, state: 'failed' }),
    );
    return () => {
      active = false;
    };
  }, [userId, key, calls, startSync]);
  const progress: Upload =
    sent.state !== 'idle' && sent.key === key
      ? sent
      : needsUpload
        ? { state: 'running' }
        : { state: 'idle' };

  if (!embedded && (!repo.available || !state.ready)) return null;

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

  async function exportData(source: 'account' | 'device' = 'account') {
    setBusy(true);
    setNotice(undefined);
    try {
      await (source === 'account' ? download() : downloadLocal());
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
  const lastSync = sync.state.lastAt
    ? new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(
        new Date(sync.state.lastAt),
      )
    : undefined;
  if (embedded)
    return (
      // The Ayarlar page (Stitch design, 2026-12-09): the account, the app's preferences, then
      // the data and, last, the account actions.
      <div id="account" className={styles.page}>
        {notice && (
          <p className={styles.status} role="status">
            {notice}
          </p>
        )}

        <section className={styles.pageCard} aria-label={messages.account.title}>
          {account ? (
            <div className={styles.accountRow}>
              <span className={styles.avatar} aria-hidden="true">
                {(account.email ?? '?').charAt(0).toLocaleUpperCase()}
              </span>
              <span className={styles.identityText}>
                <span className={styles.email}>{account.email ?? messages.account.signedIn}</span>
                <span className={styles.via}>
                  {account.provider === 'apple'
                    ? messages.account.viaApple
                    : messages.account.viaGoogle}
                </span>
                {lastSync && (
                  <span className={styles.via}>
                    {format(messages.account.lastSync, { time: lastSync })}
                  </span>
                )}
              </span>
              {/* The real state of the sync (ADR 0034), not a fixed "Yedeklendi". */}
              {sync.state.phase === 'failed' ? (
                <button type="button" className={styles.chipFailed} onClick={sync.syncNow}>
                  {messages.account.syncFailed} · {messages.account.retry}
                </button>
              ) : (
                <span
                  className={
                    sync.state.phase === 'synced' || sync.state.phase === 'off'
                      ? styles.chipBacked
                      : styles.chipWaiting
                  }
                  role="status"
                >
                  {(sync.state.phase === 'synced' || sync.state.phase === 'off') && (
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      <circle cx="12" cy="12" r="9" />
                      <path d="m8 12.5 2.8 2.8L16.5 9.5" />
                    </svg>
                  )}
                  {sync.state.phase === 'syncing'
                    ? messages.account.syncing
                    : sync.state.phase === 'offline'
                      ? messages.account.offline
                      : messages.account.backedUp}
                </span>
              )}
            </div>
          ) : (
            <div className={styles.connectRow}>
              <span className={styles.connectText}>
                <h2 className={styles.connectTitle}>
                  {/* Decided by the build's keys, the same on the server and in the browser (the
                      repository is only known in the browser: a hydration mismatch otherwise). */}
                  {(state.ready ? repo.available : HAS_ACCOUNTS)
                    ? messages.settings.connectTitle
                    : messages.account.guestTitle}
                </h2>
                <span>{messages.settings.connectText}</span>
              </span>
              {repo.available && state.ready && (
                <>
                  <button
                    type="button"
                    className={styles.signInWide}
                    onClick={() => setDialog(true)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      <path d="M7 18a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.75 3.75 0 0 1 17.5 18Z" />
                      <path d="m9.5 13.5 2.5-2.5 2.5 2.5M12 11v5" />
                    </svg>
                    {messages.account.guestSignIn}
                  </button>
                  <SignInDialog repository={repo} open={dialog} onClose={() => setDialog(false)} />
                </>
              )}
            </div>
          )}
          {account && (
            <UploadStatus
              upload={progress}
              already={progress.state === 'idle'}
              onRetry={() => setAttempt((n) => n + 1)}
              quiet
            />
          )}
        </section>

        <section className={styles.pageCard} aria-label={messages.settings.prefsLabel}>
          <div className={styles.prefs}>{children}</div>
        </section>

        <section className={styles.pageCard} aria-label={messages.settings.dataLabel}>
          <div className={styles.dataRow}>
            <span className={styles.rowText}>
              <span className={styles.rowTitle}>{messages.account.exportData}</span>
              <span className={styles.rowHint}>{messages.settings.exportHint}</span>
            </span>
            <button
              type="button"
              className={styles.secondary}
              disabled={busy}
              onClick={() => void exportData(account ? 'account' : 'device')}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" />
              </svg>
              {messages.account.exportData}
            </button>
          </div>
          {account && (
            <div className={styles.accountFoot}>
              <button
                type="button"
                className={styles.secondary}
                disabled={busy}
                aria-describedby="account-signout-note"
                onClick={() => void signOut()}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M14 16l4-4-4-4M18 12H9" />
                </svg>
                {messages.account.signOut}
              </button>
              <p id="account-signout-note" className="visually-hidden">
                {messages.account.signOutNote}
              </p>
              <button
                type="button"
                className={styles.deleteLink}
                disabled={busy}
                onClick={() => setRemoving('warn')}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M5 7h14M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
                </svg>
                {messages.account.deleteAccount}
              </button>
              <DeleteAccountDialog
                step={removing}
                busy={busy}
                keepLocal={keepLocal}
                onKeepLocal={setKeepLocal}
                onContinue={() => setRemoving('confirm')}
                onDelete={() => void deleteAccount()}
                onClose={() => setRemoving(undefined)}
              />
            </div>
          )}
        </section>
      </div>
    );

  return (
    <section
      id="account"
      className={embedded ? styles.embedded : styles.card}
      aria-labelledby="account-title"
    >
      <h2 id="account-title" className={embedded ? 'visually-hidden' : styles.title}>
        {messages.account.title}
      </h2>
      {notice && (
        <p className={styles.status} role="status">
          {notice}
        </p>
      )}
      {account ? (
        <>
          {/* Laid out like a settings screen (2026-12-09 review): who you are, the settings, a
              row to download your data, and the account actions last, as full-width buttons. */}
          <div className={styles.identity}>
            <span className={styles.avatar} aria-hidden="true">
              {(account.email ?? '?').charAt(0).toLocaleUpperCase()}
            </span>
            <span className={styles.identityText}>
              <span className={styles.who}>
                {account.email
                  ? format(messages.account.signedInAs, { email: account.email })
                  : messages.account.signedIn}
              </span>
              <UploadStatus
                upload={progress}
                already={progress.state === 'idle'}
                onRetry={() => setAttempt((n) => n + 1)}
              />
            </span>
          </div>
          {children}
          <button
            type="button"
            className={styles.settingsRow}
            disabled={busy}
            onClick={() => void exportData()}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" />
            </svg>
            <span>{messages.account.exportData}</span>
          </button>
          <div className={styles.accountActions}>
            <button
              type="button"
              className={styles.signOutButton}
              disabled={busy}
              aria-describedby="account-signout-note"
              onClick={() => void signOut()}
            >
              {messages.account.signOut}
            </button>
            <button
              type="button"
              className={styles.deleteButton}
              disabled={busy}
              onClick={() => setRemoving('warn')}
            >
              {messages.account.deleteAccount}
            </button>
            <DeleteAccountDialog
              step={removing}
              busy={busy}
              keepLocal={keepLocal}
              onKeepLocal={setKeepLocal}
              onContinue={() => setRemoving('confirm')}
              onDelete={() => void deleteAccount()}
              onClose={() => setRemoving(undefined)}
            />
            <p id="account-signout-note" className={styles.actionsNote}>
              {messages.account.signOutNote}
            </p>
          </div>
        </>
      ) : (
        <>
          <p className={styles.note}>{messages.account.intro}</p>
          {embedded && !choosing && (
            <button
              type="button"
              className={styles.backupButton}
              aria-expanded={false}
              onClick={() => setChoosing(true)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M7 18a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.75 3.75 0 0 1 17.5 18Z" />
                <path d="m9.5 13.5 2.5-2.5 2.5 2.5M12 11v5" />
              </svg>
              {messages.account.backup}
            </button>
          )}
          {(!embedded || choosing) && (
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.provider}
                disabled={busy}
                onClick={() => void signIn('google')}
              >
                {/* Google's colored G, kept as a file: brand colors are not theme tokens. */}
                {/* eslint-disable-next-line @next/next/no-img-element -- a tiny static SVG, like the flags */}
                <img src="/brand/google-g.svg" alt="" width={18} height={18} />
                {messages.account.google}
              </button>
              <button
                type="button"
                className={`${styles.provider} ${styles.apple}`}
                disabled={busy}
                onClick={() => void signIn('apple')}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M16.4 12.6c0-2.4 2-3.5 2-3.6a4.3 4.3 0 0 0-3.4-1.8c-1.4-.2-2.8.8-3.5.8s-1.8-.8-3-.8a4.5 4.5 0 0 0-3.8 2.3c-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2-1.1 2.8-2.3a9.8 9.8 0 0 0 1.3-2.6 3.9 3.9 0 0 1-2.5-3.6ZM14.1 5.5A4 4 0 0 0 15 2.6a4.1 4.1 0 0 0-2.7 1.4 3.8 3.8 0 0 0-1 2.8 3.4 3.4 0 0 0 2.8-1.3Z" />
                </svg>
                {messages.account.apple}
              </button>
            </div>
          )}
          {failed && (
            <p className={styles.error} role="alert">
              {messages.account.failed}
            </p>
          )}
          {children}
        </>
      )}
    </section>
  );
}

function UploadStatus({
  upload,
  already,
  onRetry,
  quiet = false,
}: {
  upload: Upload;
  already: boolean;
  onRetry: () => void;
  /** In the settings card the "Yedeklendi" chip already says it; show only progress or errors. */
  quiet?: boolean;
}) {
  const messages = useMessages();
  if (already && quiet) return null;
  if (already)
    return (
      <p className={styles.synced}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
        {messages.account.upToDate}
      </p>
    );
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
