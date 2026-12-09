'use client';

import { useId, useState, type FormEvent } from 'react';
import {
  CHECKLIST_CATEGORIES,
  CHECKLIST_MAX,
  CHECKLIST_TEXT_MAX_LENGTH,
  checklistProgress,
  copyChecklist,
  SUGGESTED_CHECKLIST,
  type ChecklistCategory,
  type ChecklistItem,
  type Trip,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { newId } from '../../lib/id';
import { useMessages } from '../I18nProvider';
import styles from './TripChecklist.module.css';

/**
 * "Hazırlık" (Phase 3.5 spec §5.2, Stitch design 2026-12-09): the trip's checklist by group,
 * with its progress, a suggested list to start from, the user's own items and copying another
 * trip's list. It never says a visa or a passport is valid.
 */
export function TripChecklist({
  items,
  otherTrips,
  onChange,
  onRemoved,
}: {
  items: readonly ChecklistItem[];
  /** Trips with a checklist to copy from. */
  otherTrips: readonly Trip[];
  onChange: (items: ChecklistItem[]) => Promise<boolean>;
  onRemoved: (before: ChecklistItem[], text: string) => void;
}) {
  const messages = useMessages();
  const t = messages.prep;
  const inputId = useId();
  const [adding, setAdding] = useState(false);
  const [copying, setCopying] = useState(false);
  const [text, setText] = useState('');
  const [category, setCategory] = useState<ChecklistCategory>('other');
  const progress = checklistProgress(items);
  const full = items.length >= CHECKLIST_MAX;
  const sources = otherTrips.filter((trip) => trip.checklist?.length);

  const save = (next: ChecklistItem[]) => {
    track({ name: 'checklist_used' });
    return onChange(next.slice(0, CHECKLIST_MAX));
  };

  async function add(event: FormEvent) {
    event.preventDefault();
    const clean = text.trim();
    if (!clean || [...clean].length > CHECKLIST_TEXT_MAX_LENGTH) return;
    if (await save([...items, { id: newId(), text: clean, done: false, category }])) {
      setText('');
      setAdding(false);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="trip-prep">
      <div className={styles.head}>
        <h2 id="trip-prep" className={styles.title}>
          {t.title}
        </h2>
        {progress.total > 0 && (
          <span className={styles.count}>
            {format(t.progress, { done: progress.done, total: progress.total })}
          </span>
        )}
      </div>

      {progress.total > 0 ? (
        <>
          <span
            className={styles.bar}
            role="progressbar"
            aria-label={t.title}
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.done}
            style={{ ['--progress' as string]: `${(progress.done / progress.total) * 100}%` }}
          />
          <div className={styles.groups}>
            {CHECKLIST_CATEGORIES.map((group) => {
              const list = items.filter((item) => item.category === group);
              if (list.length === 0) return null;
              return (
                <div
                  key={group}
                  className={styles.group}
                  role="group"
                  aria-label={t.categories[group]}
                >
                  <span className={styles.groupTitle}>{t.categories[group]}</span>
                  <ul className={styles.items}>
                    {list.map((item) => (
                      <li key={item.id} className={styles.item}>
                        <label className={styles.check}>
                          <input
                            type="checkbox"
                            checked={item.done}
                            onChange={() =>
                              void save(
                                items.map((i) => (i.id === item.id ? { ...i, done: !i.done } : i)),
                              )
                            }
                          />
                          <span
                            className={styles.text}
                            data-done={item.done || undefined}
                            title={item.text}
                          >
                            {item.text}
                            {item.due && (
                              <span className={styles.due}>
                                {' '}
                                · {item.due.slice(5).split('-').reverse().join('.')}
                              </span>
                            )}
                          </span>
                        </label>
                        <button
                          type="button"
                          className={styles.remove}
                          aria-label={format(t.remove, { item: item.text })}
                          onClick={() => {
                            const before = [...items];
                            void save(items.filter((i) => i.id !== item.id)).then(
                              (ok) =>
                                ok && onRemoved(before, format(t.removed, { item: item.text })),
                            );
                          }}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                            <path d="M6 6l12 12M18 6 6 18" />
                          </svg>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <p className={styles.empty}>{t.empty}</p>
      )}

      {adding && (
        <form className={styles.form} onSubmit={(event) => void add(event)}>
          <label htmlFor={inputId} className="visually-hidden">
            {t.itemLabel}
          </label>
          <input
            id={inputId}
            className={styles.input}
            value={text}
            maxLength={CHECKLIST_TEXT_MAX_LENGTH}
            placeholder={t.placeholder}
            onChange={(event) => setText(event.target.value)}
            autoFocus
          />
          <select
            className={styles.select}
            aria-label={t.categoryLabel}
            value={category}
            onChange={(event) => setCategory(event.target.value as ChecklistCategory)}
          >
            {CHECKLIST_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t.categories[c]}
              </option>
            ))}
          </select>
          <button type="submit" className={styles.primary} disabled={!text.trim()}>
            {t.add}
          </button>
          <button type="button" className={styles.ghost} onClick={() => setAdding(false)}>
            {messages.trips.cancel}
          </button>
        </form>
      )}

      {copying && (
        <div className={styles.form} role="group" aria-label={t.copy}>
          <ul className={styles.sources}>
            {sources.map((trip) => (
              <li key={trip.id}>
                <button
                  type="button"
                  className={styles.source}
                  onClick={() => {
                    void save([...items, ...copyChecklist(trip.checklist ?? [], newId)]).then(
                      (ok) => ok && setCopying(false),
                    );
                  }}
                >
                  {trip.title}
                  <span>{format(t.items, { count: trip.checklist?.length ?? 0 })}</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className={styles.ghost} onClick={() => setCopying(false)}>
            {messages.trips.cancel}
          </button>
        </div>
      )}

      {!adding && !copying && (
        <div className={styles.actions}>
          {items.length === 0 && (
            <button
              type="button"
              className={styles.secondary}
              onClick={() =>
                void save(
                  SUGGESTED_CHECKLIST.map((s) => ({
                    id: newId(),
                    text: t.suggested[s.key as keyof typeof t.suggested],
                    done: false,
                    category: s.category,
                  })),
                )
              }
            >
              {t.addSuggested}
            </button>
          )}
          {!full && (
            <button type="button" className={styles.secondary} onClick={() => setAdding(true)}>
              {t.addItem}
            </button>
          )}
          {sources.length > 0 && !full && (
            <button type="button" className={styles.ghost} onClick={() => setCopying(true)}>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <rect x="9" y="9" width="11" height="11" rx="2" />
                <path d="M5 15V5a2 2 0 0 1 2-2h8" />
              </svg>
              {t.copy}
            </button>
          )}
        </div>
      )}
      <p className={styles.note}>{t.visaNote}</p>
    </section>
  );
}
