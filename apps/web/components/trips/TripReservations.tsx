'use client';

import { useId, useState, type FormEvent } from 'react';
import {
  getPlaceName,
  RESERVATION_ADDRESS_MAX_LENGTH,
  RESERVATION_CONFIRMATION_MAX_LENGTH,
  RESERVATION_KINDS,
  RESERVATION_NAME_MAX_LENGTH,
  RESERVATIONS_MAX,
  type Reservation,
  type ReservationKind,
  type Flight,
  type TripStop,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { newId } from '@postcards/app';
import { useLocale, useMessages } from '../I18nProvider';
import { TimeField } from '../TimeField';
import { RowMenu } from './RowMenu';
import { CardTitle } from './CardTitle';
import styles from './TripReservations.module.css';
import { BusyForm } from '../BusyForm';

type Draft = Omit<Reservation, 'id'>;
const EMPTY: Draft = { kind: 'hotel', name: '' };

/** Days from today to a "YYYY-MM-DD" date (UTC days). */
function daysUntil(date: string, today: string) {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 864e5);
}

/** "Haritalarda aç": a plain Google Maps search link; no API, no key (Google Maps idea, step 1). */
export function mapsLink(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/**
 * "Rezervasyonlar" (Phase 3.5 spec §5.3, Stitch 2026-12-09): bookings typed in by hand, with
 * the confirmation code to copy and the last day to cancel for free. Nothing is read from email
 * and nothing is shared.
 */
export function TripReservations({
  reservations,
  stops,
  flights = [],
  today,
  onChange,
  onRemoved,
}: {
  reservations: readonly Reservation[];
  stops: readonly TripStop[];
  /** The trip's flights, shown as boarding passes (edited in Rota). */
  flights?: readonly Flight[];
  /** "YYYY-MM-DD" */
  today: string;
  onChange: (reservations: Reservation[]) => Promise<boolean>;
  onRemoved: (before: Reservation[], text: string) => void;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const t = messages.reservations;
  const formId = useId();
  /** The reservation being edited: undefined = closed, '' = a new one. */
  const [editing, setEditing] = useState<string>();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState<string>();

  const day = (date: string) =>
    new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
      new Date(`${date}T00:00:00Z`),
    );
  const when = (date?: string, time?: string) =>
    date ? [day(date), time].filter(Boolean).join(' ') : undefined;

  const sorted = [...reservations].sort((a, b) =>
    (a.checkIn ?? '9999').localeCompare(b.checkIn ?? '9999'),
  );

  function open(r?: Reservation) {
    setFailed(false);
    setEditing(r?.id ?? '');
    const copy: Partial<Reservation> = { ...r };
    delete copy.id;
    setDraft(r ? (copy as Draft) : EMPTY);
  }

  const set = (field: keyof Draft, value: string) =>
    setDraft((d) => ({ ...d, [field]: value.trim() ? value : undefined }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    const clean = { ...draft, name: draft.name.trim() };
    if (!clean.name) return;
    // The core drops an invalid reservation from the trip; refuse here so an edit never loses it.
    if (clean.checkIn && clean.checkOut && clean.checkOut < clean.checkIn) {
      setFailed(true);
      return;
    }
    const next = editing
      ? reservations.map((r) => (r.id === editing ? { id: r.id, ...clean } : r))
      : [...reservations, { id: newId(), ...clean }];
    track({ name: 'reservation_saved', kind: clean.kind });
    if (await onChange(next)) setEditing(undefined);
    else setFailed(true);
  }

  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(undefined), 1200);
    } catch {
      // The code stays on screen to copy by hand.
    }
  }

  const stopName = (stop: TripStop) =>
    [getPlaceName(stop.countryCode)?.[locale] ?? stop.countryCode, stop.place]
      .filter(Boolean)
      .join(' · ');

  return (
    <section className={styles.card} aria-labelledby="trip-reservations">
      <div className={styles.head}>
        <CardTitle
          icon="bookings"
          sub={
            reservations.length > 0
              ? format(messages.trips.reservationsCount, { count: reservations.length })
              : undefined
          }
        >
          <h2 id="trip-reservations" className={styles.title}>
            {t.title}
          </h2>
        </CardTitle>
      </div>

      {/* The trip's dated flights as boarding passes (2026-12-10 web design); they are edited in
          Rota. */}
      {flights.filter((f) => f.date).length > 0 && (
        <ul className={styles.passes}>
          {flights
            .filter((f) => f.date)
            .map((f) => (
              <li key={f.id} className={styles.pass}>
                <span className={styles.passEnd}>
                  <span className={styles.passCode}>{f.from}</span>
                  {f.departTime && <span className={styles.passTime}>{f.departTime}</span>}
                </span>
                <span className={styles.passLine} aria-hidden="true">
                  ✈
                </span>
                <span className={styles.passEnd}>
                  <span className={styles.passCode}>{f.to}</span>
                  {f.arriveTime && <span className={styles.passTime}>{f.arriveTime}</span>}
                </span>
                <span className={styles.passMeta}>
                  {[f.flightNumber?.replace(/^([A-Z]+)(\d)/, '$1 $2'), f.date && day(f.date)]
                    .filter(Boolean)
                    .join(' · ')}
                  {f.airline && <span className={styles.passTime}>{f.airline}</span>}
                </span>
              </li>
            ))}
        </ul>
      )}

      {sorted.length === 0 && editing === undefined && <p className={styles.empty}>{t.empty}</p>}

      {sorted.length > 0 && (
        <ul className={styles.list}>
          {sorted.map((r) => {
            const left = r.cancelBy ? daysUntil(r.cancelBy, today) : undefined;
            const checkIn = when(r.checkIn, r.checkInTime);
            const checkOut = when(r.checkOut, r.checkOutTime);
            const stop = stops.find((s) => s.id === r.stopId);
            return (
              <li key={r.id} className={styles.row}>
                <div className={styles.top}>
                  <span className={styles.icon} data-kind={r.kind} aria-hidden="true">
                    <KindIcon kind={r.kind} />
                  </span>
                  <div className={styles.body}>
                    <span className={styles.name}>{r.name}</span>
                    {/* "Giriş: 21 Ara 15:00 · Çıkış: 23 Ara 11:00" for a stay; "23 Ara 09:30 ·
                        Nozomi 21 · Vagon 7" (the time and the note) for the rest (Stitch). */}
                    {(r.kind === 'hotel' ? checkIn || checkOut : checkIn || r.note) && (
                      <span className={styles.meta}>
                        {(r.kind === 'hotel'
                          ? [
                              checkIn && format(t.checkInAt, { when: checkIn }),
                              checkOut && format(t.checkOutAt, { when: checkOut }),
                            ]
                          : [checkIn, checkOut && `→ ${checkOut}`, r.note]
                        )
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    )}
                    {stop && <span className={styles.stop}>{stopName(stop)}</span>}
                  </div>
                  {r.confirmation && (
                    <button
                      type="button"
                      className={styles.code}
                      aria-label={format(t.copyCode, { code: r.confirmation })}
                      onClick={() => void copy(r.confirmation as string)}
                    >
                      <span aria-live="polite">
                        {copied === r.confirmation ? t.copied : r.confirmation}
                      </span>
                      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <rect x="9" y="9" width="11" height="11" rx="2" />
                        <path d="M5 15V5a2 2 0 0 1 2-2h8" />
                      </svg>
                    </button>
                  )}
                  <RowMenu
                    label={format(messages.trips.actions, { item: r.name })}
                    items={[
                      { label: messages.trips.edit, onSelect: () => open(r) },
                      {
                        label: messages.trips.remove,
                        danger: true,
                        onSelect: () => {
                          const before = [...reservations];
                          void onChange(reservations.filter((x) => x.id !== r.id)).then(
                            (ok) => ok && onRemoved(before, format(t.removed, { name: r.name })),
                          );
                        },
                      },
                    ]}
                  />
                </div>
                {r.address && (
                  <a
                    className={styles.address}
                    href={mapsLink(r.address)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {r.address}
                    <span className="visually-hidden"> ({t.openInMaps})</span>
                  </a>
                )}
                {r.cancelBy && left !== undefined && (
                  <span className={styles.cancel} data-past={left < 0 || undefined}>
                    <span className={styles.dot} aria-hidden="true" />
                    {left < 0
                      ? format(t.cancelPassed, { date: day(r.cancelBy) })
                      : format(t.cancelBy, { date: day(r.cancelBy) })}
                    {left >= 0 && left <= 7 && ` · ${format(t.daysLeft, { count: left })}`}
                  </span>
                )}
                {r.note && r.kind === 'hotel' && <p className={styles.note}>{r.note}</p>}
              </li>
            );
          })}
        </ul>
      )}

      {editing !== undefined ? (
        <BusyForm
          className={styles.form}
          aria-label={editing ? t.editTitle : t.add}
          onSubmit={submit}
        >
          <div className={styles.kinds} role="radiogroup" aria-label={t.kind}>
            {RESERVATION_KINDS.map((kind) => (
              <label key={kind} className={styles.kind}>
                <input
                  type="radio"
                  name={`${formId}-kind`}
                  checked={draft.kind === kind}
                  onChange={() => setDraft((d) => ({ ...d, kind }))}
                />
                <span>{t.kinds[kind]}</span>
              </label>
            ))}
          </div>
          <label className={styles.field}>
            <span>{t.name}</span>
            <input
              value={draft.name}
              maxLength={RESERVATION_NAME_MAX_LENGTH}
              placeholder={t.namePlaceholder}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              required
              autoFocus
            />
          </label>
          {stops.length > 0 && (
            <label className={styles.field}>
              <span>{t.stop}</span>
              <select value={draft.stopId ?? ''} onChange={(e) => set('stopId', e.target.value)}>
                <option value="">{t.noStop}</option>
                {stops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {stopName(s)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className={styles.pair}>
            <label className={styles.field}>
              <span>{draft.kind === 'hotel' ? t.checkIn : t.start}</span>
              <input
                type="date"
                value={draft.checkIn ?? ''}
                onChange={(e) => set('checkIn', e.target.value)}
              />
            </label>
            <label className={styles.field}>
              <span>{t.time}</span>
              <TimeField value={draft.checkInTime ?? ''} onChange={(v) => set('checkInTime', v)} />
            </label>
          </div>
          <div className={styles.pair}>
            <label className={styles.field}>
              <span>{draft.kind === 'hotel' ? t.checkOut : t.end}</span>
              <input
                type="date"
                value={draft.checkOut ?? ''}
                onChange={(e) => set('checkOut', e.target.value)}
              />
            </label>
            <label className={styles.field}>
              <span>{t.time}</span>
              <TimeField
                value={draft.checkOutTime ?? ''}
                onChange={(v) => set('checkOutTime', v)}
              />
            </label>
          </div>
          <label className={styles.field}>
            <span>{t.address}</span>
            <input
              value={draft.address ?? ''}
              maxLength={RESERVATION_ADDRESS_MAX_LENGTH}
              onChange={(e) => set('address', e.target.value)}
            />
          </label>
          <div className={styles.pair}>
            <label className={styles.field}>
              <span>{t.confirmation}</span>
              <input
                value={draft.confirmation ?? ''}
                maxLength={RESERVATION_CONFIRMATION_MAX_LENGTH}
                autoComplete="off"
                onChange={(e) => set('confirmation', e.target.value)}
              />
            </label>
            <label className={styles.field}>
              <span>{t.cancelByLabel}</span>
              <input
                type="date"
                value={draft.cancelBy ?? ''}
                onChange={(e) => set('cancelBy', e.target.value)}
              />
            </label>
          </div>
          {failed && (
            <p className={styles.error} role="alert">
              {t.invalid}
            </p>
          )}
          <div className={styles.actions}>
            <button type="submit" className={styles.primary} disabled={!draft.name.trim()}>
              {messages.trips.save}
            </button>
            <button type="button" className={styles.ghost} onClick={() => setEditing(undefined)}>
              {messages.trips.cancel}
            </button>
          </div>
        </BusyForm>
      ) : (
        reservations.length < RESERVATIONS_MAX && (
          <div className={styles.actions}>
            <button type="button" className={styles.secondary} onClick={() => open()}>
              {t.addButton}
            </button>
          </div>
        )
      )}
      <p className={styles.private}>{t.privateNote}</p>
    </section>
  );
}

function KindIcon({ kind }: { kind: ReservationKind }) {
  const paths: Record<ReservationKind, string> = {
    hotel: 'M3 19V7m0 8h18v4M3 11h7a2 2 0 0 1 2 2v2m0-4h6a3 3 0 0 1 3 3v1M6 11a1.5 1.5 0 1 0 0-.01',
    car: 'M5 16V12l2-5h10l2 5v4M5 16h14M5 16v2m14-2v2M7.5 13.5h.01M16.5 13.5h.01',
    rail: 'M7 4h10a2 2 0 0 1 2 2v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2zM5 10h14M8 21l2-4m6 4-2-4',
    activity:
      'M4 9V7a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2a2 2 0 0 0 0 4v2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-2a2 2 0 0 0 0-4zM14 6v10',
    other: 'M12 3v4m0 10v4M3 12h4m10 0h4',
  };
  return (
    <svg viewBox="0 0 24 24" focusable="false">
      <path d={paths[kind]} />
    </svg>
  );
}
