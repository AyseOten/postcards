'use client';

import type { CountryCode } from '@postcards/core';
import { getPlaceName } from '@postcards/core';
import type { SyncConflict } from '@postcards/data';
import { format } from '@postcards/i18n';
import { useBusy } from '@postcards/app';
import { useLocale, useMessages } from './I18nProvider';
import styles from './SyncConflicts.module.css';

/**
 * Changes on this device that a newer one from another device overtook (2026-12-10, ADR 0034
 * amendment): the newest record still wins, but nothing is lost without the user knowing.
 * "Bu cihazdakini kullan" brings this device's version back; "Tamam" keeps the newer one.
 */
export function SyncConflicts({
  conflicts,
  onKeep,
  onDismiss,
}: {
  conflicts: readonly SyncConflict[];
  onKeep: (id: string) => Promise<void>;
  onDismiss: (id: string) => void;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const { busy, run } = useBusy();
  const conflict = conflicts[0];
  if (!conflict) return null;
  const t = messages.account;
  const record = conflict.mine.record as {
    title?: string;
    countryCode?: CountryCode;
  };
  const country = record.countryCode
    ? (getPlaceName(record.countryCode)?.[locale] ?? record.countryCode)
    : '';
  const item = {
    trips: format(t.itemTrip, { title: record.title ?? '' }),
    memories: t.itemMemory,
    country_marks: format(t.itemMark, { country }),
    ratings: format(t.itemRating, { country }),
    travel_lists: format(t.itemList, { country }),
  }[conflict.table];
  const removedHere = conflict.mine.op === 'remove';
  const text = format(
    removedHere
      ? t.conflictUnremoved
      : conflict.theirs === 'removed'
        ? t.conflictRemoved
        : t.conflictChanged,
    { item },
  );

  return (
    <div className={styles.notice} role="status">
      <p className={styles.text}>
        {text}
        {conflicts.length > 1 && <span className={styles.more}> (+{conflicts.length - 1})</span>}
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.primary}
          disabled={busy}
          aria-busy={busy || undefined}
          onClick={() => void run(() => onKeep(conflict.id))}
        >
          {removedHere ? t.removeAgain : t.keepMine}
        </button>
        <button
          type="button"
          className={styles.secondary}
          disabled={busy}
          onClick={() => onDismiss(conflict.id)}
        >
          {t.conflictOk}
        </button>
      </div>
    </div>
  );
}
