'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  FIRST_VISIT_YEAR_MIN,
  getMarkable,
  isSchengen,
  MARK_STATUSES,
  NOTE_MAX_LENGTH,
  noteLength,
  type CountryCode,
  type CountryMark,
  type MarkDetails,
  type MarkStatus,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import styles from './CountryDetail.module.css';
import { StatusIcon } from './StatusIcon';

/** Typing pauses this long before the note is saved. */
const NOTE_SAVE_DELAY = 700;

interface CountryDetailProps {
  code: CountryCode;
  name: string;
  mark: CountryMark | undefined;
  /** Same as the menu: tapping the selected status removes the mark. */
  onChoose: (status: MarkStatus) => void;
  onSave: (details: MarkDetails) => Promise<boolean>;
  onClose: () => void;
}

/**
 * Country detail (SPEC.md §5.2): status, the earned passport stamp, first-visit year and a short
 * note. A sheet from the bottom on phones and a centred card on wide screens. Changes save as
 * you go; there is no save button.
 */
export function CountryDetail({ code, name, mark, onChoose, onSave, onClose }: CountryDetailProps) {
  const messages = useMessages();
  const locale = useLocale();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [year, setYear] = useState(mark?.firstVisitYear ? String(mark.firstVisitYear) : '');
  const [note, setNote] = useState(mark?.note ?? '');
  const [saved, setSaved] = useState(0);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef({ year, note });
  useEffect(() => {
    latest.current = { year, note };
  });

  const continent = getMarkable(code)?.continent;
  const beenThere = mark?.status === 'visited' || mark?.status === 'lived';
  const tooLong = noteLength(note.trim()) > NOTE_MAX_LENGTH;
  const label = {
    visited: messages.status.visited,
    lived: messages.status.lived,
    wishlist: messages.status.wishlistShort,
  };

  const save = useCallback(
    async (next: { year: string; note: string }) => {
      if (!mark || noteLength(next.note.trim()) > NOTE_MAX_LENGTH) return;
      const ok = await onSave({
        ...(next.year ? { firstVisitYear: Number(next.year) } : {}),
        note: next.note,
      });
      if (ok) setSaved((n) => n + 1);
    },
    [mark, onSave],
  );

  /** Saves a pending note at once, then closes. */
  const close = useCallback(() => {
    if (noteTimer.current) {
      clearTimeout(noteTimer.current);
      noteTimer.current = undefined;
      void save(latest.current);
    }
    onClose();
  }, [onClose, save]);

  // Focus inside, keep Tab inside, Escape closes, the page behind does not scroll.
  useEffect(() => {
    const element = panel.current;
    const previous = document.activeElement as HTMLElement | null;
    element?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close();
        return;
      }
      if (event.key !== 'Tab' || !element) return;
      const focusable = [
        ...element.querySelectorAll<HTMLElement>('button, select, textarea, [href]'),
      ].filter((el) => !el.hasAttribute('disabled'));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [close]);

  const thisYear = new Date().getFullYear();
  const years: number[] = [];
  for (let y = thisYear; y >= FIRST_VISIT_YEAR_MIN; y -= 1) years.push(y);

  return (
    <div
      className={styles.backdrop}
      onPointerDown={(event) => event.target === event.currentTarget && close()}
    >
      <div
        ref={panel}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-autofocus
      >
        <header className={styles.header}>
          <span className={styles.flag} aria-hidden="true">
            <Flag code={code} />
          </span>
          <div className={styles.heading}>
            <h2 id={titleId} className={styles.title}>
              {name}
            </h2>
            <p className={styles.meta}>
              {continent && <span>{messages.continents[continent]}</span>}
              {isSchengen(code) && <span className={styles.chip}>{messages.detail.schengen}</span>}
            </p>
          </div>
          <button
            type="button"
            className={styles.close}
            aria-label={messages.detail.close}
            onClick={close}
          >
            <svg
              viewBox="0 0 24 24"
              width="1.1em"
              height="1.1em"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M6 6l12 12M18 6 6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </header>

        <div className={styles.statuses} role="group" aria-label={messages.detail.status}>
          {MARK_STATUSES.map((option) => (
            <button
              key={option}
              type="button"
              className={styles.status}
              data-status={option}
              aria-pressed={mark?.status === option}
              onClick={() => onChoose(option)}
            >
              <StatusIcon status={option} />
              {label[option]}
            </button>
          ))}
        </div>

        <section className={styles.stampArea} aria-label={messages.detail.stamp}>
          {beenThere ? (
            <div className={styles.stamp} data-status={mark?.status}>
              <span className={styles.stampFlag} aria-hidden="true">
                <Flag code={code} />
              </span>
              <span className={styles.stampName}>{name}</span>
              <span className={styles.stampYear}>{year || mark?.createdAt.slice(0, 4)}</span>
            </div>
          ) : (
            <div className={styles.stampEmpty}>
              <span aria-hidden="true">
                <Flag code={code} />
              </span>
              <span>{messages.detail.noStamp}</span>
            </div>
          )}
        </section>

        {mark && (
          <div className={styles.fields}>
            {beenThere && (
              <label className={styles.field}>
                <span className={styles.label}>{messages.detail.year}</span>
                <select
                  className={styles.select}
                  value={year}
                  onChange={(event) => {
                    setYear(event.target.value);
                    void save({ year: event.target.value, note });
                  }}
                >
                  <option value="">{messages.detail.yearNone}</option>
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className={styles.field}>
              <span className={styles.labelRow}>
                <span className={styles.label}>{messages.detail.note}</span>
                <span className={styles.count} data-over={tooLong || undefined}>
                  {format(messages.detail.noteCount, {
                    count: noteLength(note.trim()),
                    max: NOTE_MAX_LENGTH,
                  })}
                </span>
              </span>
              <textarea
                className={styles.textarea}
                rows={3}
                value={note}
                placeholder={messages.detail.notePlaceholder}
                aria-invalid={tooLong || undefined}
                onChange={(event) => {
                  const value = event.target.value;
                  setNote(value);
                  if (noteTimer.current) clearTimeout(noteTimer.current);
                  noteTimer.current = setTimeout(() => {
                    noteTimer.current = undefined;
                    void save({ year: latest.current.year, note: value });
                  }, NOTE_SAVE_DELAY);
                }}
              />
              {tooLong && (
                <span className={styles.error}>
                  {format(messages.detail.noteTooLong, { max: NOTE_MAX_LENGTH })}
                </span>
              )}
            </label>
          </div>
        )}

        <Link href={`/${locale}/explore/${code.toLowerCase()}`} className={styles.pageLink}>
          {messages.countryPage.open}
          <span aria-hidden="true">›</span>
        </Link>

        <p className={styles.saved} role="status" key={saved} data-visible={saved > 0 || undefined}>
          {saved > 0 ? messages.detail.saved : ''}
        </p>
      </div>
    </div>
  );
}
