'use client';

import Link from 'next/link';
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
import { useLocale, useMessages } from './I18nProvider';
import styles from './AccountInvite.module.css';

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
  const locale = useLocale();
  const [repo] = useState(() => account ?? accountRepository());
  const [show, setShow] = useState(false);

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
  return (
    <aside className={styles.card} aria-labelledby="account-invite-title">
      <div className={styles.text}>
        <h2 id="account-invite-title" className={styles.title}>
          {messages.account.inviteTitle}
        </h2>
        <p>{messages.account.inviteText}</p>
      </div>
      <div className={styles.actions}>
        <Link
          href={`/${locale}/passport#account`}
          className={styles.primary}
          onClick={() => track({ name: 'account_invite_opened' })}
        >
          {messages.account.inviteOpen}
        </Link>
        <button
          type="button"
          className={styles.later}
          onClick={() => {
            setShow(false);
            void prefs.setInviteSnoozedUntil(inviteSnoozeUntil(now())).catch(() => {});
          }}
        >
          {messages.account.inviteLater}
        </button>
      </div>
    </aside>
  );
}
