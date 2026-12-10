'use client';

import { useEffect, useRef, useState } from 'react';
import type { AccountRepository, SignInProvider } from '@postcards/data';
import { track } from '../lib/analytics';
import { useLocale, useMessages } from './I18nProvider';
import styles from './SignInDialog.module.css';

/**
 * "Giriş yap" (Stitch design, 2026-12-09): a modal with Google and Apple, the promise that the
 * data on this device moves along, and a way to carry on without an account. A native <dialog>,
 * so focus stays inside, Escape closes it and the page behind is inert.
 */
export function SignInDialog({
  repository,
  open,
  onClose,
}: {
  repository: AccountRepository;
  open: boolean;
  onClose: () => void;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      // jsdom has no showModal; fall back to the open attribute there.
      if (typeof element.showModal === 'function') element.showModal();
      else element.setAttribute('open', '');
    }
    if (!open && element.open) element.close?.();
  }, [open]);

  async function signIn(provider: SignInProvider) {
    setBusy(true);
    setFailed(false);
    track({ name: 'sign_in_started', provider });
    try {
      // Leaves for the provider and comes back to this page.
      await repository.signIn(provider, window.location.href);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="sign-in-title"
      onClose={onClose}
      onClick={(event) => {
        // A click on the dimmed backdrop (the dialog element itself) closes it.
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className={styles.panel}>
        <button
          type="button"
          className={styles.close}
          aria-label={messages.signIn.close}
          onClick={onClose}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>

        <div className={styles.head}>
          <span className={styles.badge} aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M7 18a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.75 3.75 0 0 1 17.5 18Z" />
              <path d="m9.5 13 2 2 3.5-3.5" />
            </svg>
          </span>
          <h2 id="sign-in-title" className={styles.title}>
            {messages.signIn.title}
          </h2>
          <p className={styles.text}>{messages.signIn.text}</p>
        </div>

        <div className={styles.providers}>
          <button
            type="button"
            className={styles.google}
            disabled={busy}
            onClick={() => void signIn('google')}
          >
            {/* Google's colored G, kept as a file: brand colors are not theme tokens. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- a tiny static SVG, like the flags */}
            <img src="/brand/google-g.svg" alt="" width={16} height={16} />
            {messages.signIn.google}
          </button>
          {/* Apple asks for a solid black or white button (HIG), so this one is not navy. */}
          <button
            type="button"
            className={styles.apple}
            disabled={busy}
            onClick={() => void signIn('apple')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M16.4 12.6c0-2.4 2-3.5 2-3.6a4.3 4.3 0 0 0-3.4-1.8c-1.4-.2-2.8.8-3.5.8s-1.8-.8-3-.8a4.5 4.5 0 0 0-3.8 2.3c-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2-1.1 2.8-2.3a9.8 9.8 0 0 0 1.3-2.6 3.9 3.9 0 0 1-2.5-3.6ZM14.1 5.5A4 4 0 0 0 15 2.6a4.1 4.1 0 0 0-2.7 1.4 3.8 3.8 0 0 0-1 2.8 3.4 3.4 0 0 0 2.8-1.3Z" />
            </svg>
            {messages.signIn.apple}
          </button>
        </div>

        {failed && (
          <p className={styles.error} role="alert">
            {messages.account.failed}
          </p>
        )}

        <div className={styles.foot}>
          <p className={styles.reassure}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            {messages.signIn.reassure}
          </p>
          <button type="button" className={styles.skip} onClick={onClose}>
            {messages.signIn.skip}
          </button>
          {/* App Store 5.1.1: the terms and the privacy policy before an account is made. */}
          <p className={styles.legal}>
            {(() => {
              const [before, middle = '', after = ''] =
                messages.legal.signInNote.split(/\{terms\}|\{privacy\}/);
              return (
                <>
                  {before}
                  <a href={`/${locale}/terms`} target="_blank" rel="noopener">
                    {messages.legal.signInTerms}
                  </a>
                  {middle}
                  <a href={`/${locale}/privacy`} target="_blank" rel="noopener">
                    {messages.legal.signInPrivacy}
                  </a>
                  {after}
                </>
              );
            })()}
          </p>
        </div>
      </div>
    </dialog>
  );
}
