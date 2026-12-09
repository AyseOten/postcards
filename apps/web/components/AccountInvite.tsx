'use client';

import { useEffect, useState } from 'react';
import { inviteSnoozeUntil, shouldInviteToAccount } from '@postcards/core';
import type {
  AccountRepository,
  MarksRepository,
  PreferencesRepository,
  TripsRepository,
} from '@postcards/data';
import { track } from '../lib/analytics';
import {
  accountRepository,
  marksRepository,
  preferencesRepository,
  tripsRepository,
} from '../lib/repositories';
import { useMessages } from './I18nProvider';
import styles from './AccountInvite.module.css';
import { SignInDialog } from './SignInDialog';

const systemNow = () => new Date();

/**
 * The soft invitation to an optional account (Phase 4 spec §5.2, §7): after the 5th country and
 * after the first trip, never a wall. "Daha sonra" hides it for 30 days. Nothing shows while the
 * data is read, when signed in or in guest-only builds.
 */
export function AccountInvite({
  account,
  marks = marksRepository,
  trips = tripsRepository,
  prefs = preferencesRepository,
  now = systemNow,
}: {
  account?: AccountRepository;
  marks?: MarksRepository;
  trips?: TripsRepository;
  prefs?: PreferencesRepository;
  now?: () => Date;
}) {
  const messages = useMessages();
  const [repo] = useState(() => account ?? accountRepository());
  const [show, setShow] = useState(false);
  const [dialog, setDialog] = useState(false);

  useEffect(() => {
    if (!repo.available) return;
    let active = true;
    void Promise.all([repo.current(), marks.list(), trips.list(), prefs.getInviteSnoozedUntil()])
      .then(([signedIn, allMarks, allTrips, snoozedUntil]) => {
        if (!active) return;
        const countries = allMarks.filter((m) => m.status !== 'wishlist').length;
        setShow(
          shouldInviteToAccount({
            available: repo.available,
            signedIn: Boolean(signedIn),
            countries,
            trips: allTrips.length,
            ...(snoozedUntil ? { snoozedUntil } : {}),
            now: now(),
          }),
        );
      })
      .catch(() => {
        // Not shown when anything cannot be read.
      });
    const stop = repo.subscribe((signedIn) => signedIn && active && setShow(false));
    return () => {
      active = false;
      stop();
    };
  }, [repo, marks, trips, prefs, now]);

  if (!show) return null;
  const later = () => {
    setShow(false);
    void prefs.setInviteSnoozedUntil(inviteSnoozeUntil(now())).catch(() => {});
  };
  return (
    <aside className={styles.banner} aria-label={messages.signIn.bannerLead.replace(/:$/, '')}>
      <span className={styles.icon} aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="M7 18a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.75 3.75 0 0 1 17.5 18Z" />
          <path d="m9.5 13 2 2 3.5-3.5" />
        </svg>
      </span>
      <p className={styles.text}>
        <strong>{messages.signIn.bannerLead}</strong> {messages.signIn.bannerText}
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.signIn}
          onClick={() => {
            track({ name: 'account_invite_opened' });
            setDialog(true);
          }}
        >
          {messages.signIn.open}
        </button>
        <button
          type="button"
          className={styles.dismiss}
          aria-label={messages.signIn.later}
          title={messages.signIn.later}
          onClick={later}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <SignInDialog repository={repo} open={dialog} onClose={() => setDialog(false)} />
    </aside>
  );
}
