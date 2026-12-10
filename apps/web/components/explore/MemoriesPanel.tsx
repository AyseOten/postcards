'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  editPostcard,
  FIRST_VISIT_YEAR_MIN,
  newPostcard,
  POSTCARD_COMPANION_MAX_LENGTH,
  POSTCARD_COMPANIONS_MAX,
  POSTCARD_PLACES_MAX_LENGTH,
  POSTCARD_TEXT_MAX_LENGTH,
  POSTCARDS_PER_COUNTRY_MAX,
  textLength,
  type CountryCode,
  type Postcard,
  type PostcardError,
  type PostcardInput,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { newId } from '@postcards/app';
import { useLocale, useMessages } from '../I18nProvider';
import { UndoToast } from '../map/UndoToast';
import lists from './ListsPanel.module.css';
import styles from './MemoriesPanel.module.css';

/** A long memory shows this many lines, then "Devamını oku" (§5.8). */
const CLAMP_LINES = 6;
/** About six lines of text on a phone; longer memories get "Devamını oku". */
const CLAMP_CHARACTERS = 320;

interface MemoriesPanelProps {
  code: CountryCode;
  /** This country's memories, newest first. */
  memories: readonly Postcard[];
  /** The first-visit year, to start a new memory with. */
  firstVisitYear?: number;
  saveFailed?: boolean;
  onSave: (postcard: Postcard) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
  /**
   * The trips a new memory can be written in (2026-12-10: memories are written in trips). With
   * one, "Anı ekle" opens it; with more, it asks which. Without any, the memory is written here.
   */
  trips?: readonly TripLink[];
  /** The trip each memory belongs to, shown under it as a link. */
  tripOf?: (memory: Postcard) => TripLink | undefined;
}

export interface TripLink {
  id: string;
  title: string;
}

/** The trip page with its memory form open. */
const newMemoryHref = (locale: string, trip: TripLink) =>
  `/${locale}/trips/${trip.id}?memory=new#trip-memories`;

/**
 * "Anıların" (Phase 2 spec §5.8, ADR 0023): a diary for a visited or lived country. Each memory
 * has a text and, if the user likes, when, who was there and where. Shown only for a country the
 * user has been to; everything stays on the device.
 */
export function MemoriesPanel({
  code,
  memories,
  firstVisitYear,
  saveFailed,
  onSave,
  onRemove,
  trips = [],
  tripOf,
}: MemoriesPanelProps) {
  const messages = useMessages();
  const locale = useLocale();
  const titleId = useId();
  const [adding, setAdding] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [editing, setEditing] = useState<string>();
  const [open, setOpen] = useState<string>();
  const [removed, setRemoved] = useState<Postcard>();
  const full = memories.length >= POSTCARDS_PER_COUNTRY_MAX;
  const section = useRef<HTMLElement>(null);

  // "Anılarını yaz ›" in the country detail links to #memories; the card appears only after the
  // marks load, too late for the browser's own jump.
  useEffect(() => {
    if (window.location.hash === '#memories') section.current?.scrollIntoView({ block: 'start' });
  }, []);

  return (
    <section
      ref={section}
      id="memories"
      className={`${lists.card} ${styles.card}`}
      aria-labelledby={titleId}
    >
      {/* Title and "Anı ekle" on one line (2026-12-08 design). */}
      <div className={styles.head}>
        <h2 id={titleId} className={lists.title}>
          {messages.memories.title}
        </h2>
        {!adding && !full && trips.length === 1 && trips[0] && (
          <Link className={styles.addButton} href={newMemoryHref(locale, trips[0])}>
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M8 3.5v9M3.5 8h9" />
            </svg>
            {messages.memories.add}
          </Link>
        )}
        {!adding && !full && trips.length !== 1 && (
          <button
            type="button"
            className={styles.addButton}
            aria-expanded={trips.length > 1 ? choosing : undefined}
            onClick={() => {
              if (trips.length > 1) {
                setChoosing((v) => !v);
                return;
              }
              setAdding(true);
              setEditing(undefined);
              setOpen(undefined);
            }}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M8 3.5v9M3.5 8h9" />
            </svg>
            {messages.memories.add}
          </button>
        )}
      </div>

      {choosing && trips.length > 1 && (
        <nav className={styles.whichTrip} aria-label={messages.memories.whichTrip}>
          <p className={lists.help}>{messages.memories.whichTrip}</p>
          <ul>
            {trips.map((trip) => (
              <li key={trip.id}>
                <Link href={newMemoryHref(locale, trip)}>{trip.title}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {memories.length === 0 && !adding && <p className={lists.empty}>{messages.memories.empty}</p>}

      {adding && (
        <MemoryForm
          title={messages.memories.formTitle}
          initial={{ text: '', ...(firstVisitYear ? { date: String(firstVisitYear) } : {}) }}
          onCancel={() => setAdding(false)}
          onSubmit={async (input) => {
            const result = newPostcard(newId(), code, input, new Date());
            if (!result.ok) return result.errors;
            if (!(await onSave(result.postcard))) return [];
            track({ name: 'memory_added' });
            setAdding(false);
            return undefined;
          }}
        />
      )}
      {full && (
        <p className={lists.help}>
          {format(messages.memories.full, { max: POSTCARDS_PER_COUNTRY_MAX })}
        </p>
      )}
      {saveFailed && (
        <p className={lists.error} role="alert">
          {messages.memories.saveFailed}
        </p>
      )}

      {memories.length > 0 && (
        <ol className={styles.memories}>
          {memories.map((memory) => (
            <li key={memory.id} className={styles.memory}>
              {editing === memory.id ? (
                <MemoryForm
                  title={messages.memories.editTitle}
                  initial={{
                    text: memory.text,
                    ...(memory.date ? { date: memory.date } : {}),
                    ...(memory.companions ? { companions: memory.companions.join(', ') } : {}),
                    ...(memory.places ? { places: memory.places } : {}),
                  }}
                  onCancel={() => setEditing(undefined)}
                  onSubmit={async (input) => {
                    const result = editPostcard(memory, input, new Date());
                    if (!result.ok) return result.errors;
                    if (!(await onSave(result.postcard))) return [];
                    setEditing(undefined);
                    return undefined;
                  }}
                />
              ) : (
                <Memory
                  memory={memory}
                  trip={tripOf?.(memory)}
                  menuOpen={open === memory.id}
                  onMenu={() => setOpen(open === memory.id ? undefined : memory.id)}
                  onEdit={() => {
                    setEditing(memory.id);
                    setAdding(false);
                    setOpen(undefined);
                  }}
                  onRemove={async () => {
                    setOpen(undefined);
                    if (await onRemove(memory.id)) setRemoved(memory);
                  }}
                />
              )}
            </li>
          ))}
        </ol>
      )}

      {removed && (
        <UndoToast
          text={messages.memories.removed}
          onDismiss={() => setRemoved(undefined)}
          onUndo={() => {
            void onSave(removed);
            setRemoved(undefined);
          }}
        />
      )}
    </section>
  );
}

/** "Nisan 2024", "2024" or nothing. */
function useDateLabel() {
  const locale = useLocale();
  return (date: string | undefined) => {
    if (!date) return undefined;
    const [year, month] = date.split('-').map(Number);
    if (!month) return String(year);
    return new Intl.DateTimeFormat(locale, {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(year ?? 0, month - 1, 1)));
  };
}

function Memory({
  memory,
  trip,
  menuOpen,
  onMenu,
  onEdit,
  onRemove,
}: {
  memory: Postcard;
  /** The trip it belongs to (2026-12-10), linked under it. */
  trip?: TripLink;
  menuOpen: boolean;
  onMenu: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const dateLabel = useDateLabel();
  const [expanded, setExpanded] = useState(false);
  const textId = useId();
  const long =
    textLength(memory.text) > CLAMP_CHARACTERS || memory.text.split('\n').length > CLAMP_LINES;
  const when = dateLabel(memory.date);
  /** Names the memory for the "…" button: its date, or the start of its text. */
  const name = when ?? [...memory.text].slice(0, 30).join('');

  return (
    <article className={styles.entry}>
      <div className={styles.top}>
        {when ? (
          <time className={styles.date} dateTime={memory.date}>
            {when}
          </time>
        ) : (
          <span className={styles.date}>{messages.memories.undated}</span>
        )}
        <button
          type="button"
          className={lists.more}
          aria-expanded={menuOpen}
          aria-label={format(messages.memories.actions, { memory: name })}
          onClick={onMenu}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="5" cy="12" r="1.6" />
            <circle cx="12" cy="12" r="1.6" />
            <circle cx="19" cy="12" r="1.6" />
          </svg>
        </button>
      </div>
      {menuOpen && (
        <div className={`${lists.actions} ${styles.actions}`}>
          <button type="button" onClick={onEdit}>
            {messages.memories.edit}
          </button>
          <button type="button" data-danger onClick={onRemove}>
            {messages.memories.remove}
          </button>
        </div>
      )}
      <p
        id={textId}
        className={styles.text}
        data-clamped={(long && !expanded) || undefined}
        style={{ ['--clamp-lines' as string]: CLAMP_LINES }}
      >
        {memory.text}
      </p>
      {long && (
        <button
          type="button"
          className={lists.textLink}
          aria-expanded={expanded}
          aria-controls={textId}
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? messages.memories.less : messages.memories.more}
        </button>
      )}
      {(memory.companions?.length || memory.places) && (
        <dl className={styles.meta}>
          {memory.companions?.length ? (
            <div data-kind="with">
              <dt>
                <PeopleIcon />
                <span className="visually-hidden">{messages.memories.with}</span>
              </dt>
              <dd>{memory.companions.join(', ')}</dd>
            </div>
          ) : null}
          {memory.places && (
            <div data-kind="where">
              <dt>
                <PinIcon />
                <span className="visually-hidden">{messages.memories.where}</span>
              </dt>
              <dd>{memory.places}</dd>
            </div>
          )}
        </dl>
      )}
      {trip && (
        <Link className={styles.tripLink} href={`/${locale}/trips/${trip.id}`}>
          {format(messages.memories.fromTrip, { trip: trip.title })}
        </Link>
      )}
    </article>
  );
}

interface FormValues {
  date?: string;
  text: string;
  companions?: string;
  places?: string;
}

/**
 * Ne zaman, Yazı, Kimlerle, Nereler, with Kaydet and Vazgeç. `onSubmit` returns the errors to
 * show, or undefined when saved.
 */
export function MemoryForm({
  title,
  initial,
  onSubmit,
  onCancel,
}: {
  title: string;
  initial: FormValues;
  onSubmit: (input: PostcardInput) => Promise<PostcardError[] | undefined>;
  onCancel: () => void;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const titleId = useId();
  const errorId = useId();
  const [year, setYear] = useState(initial.date?.slice(0, 4) ?? '');
  const [month, setMonth] = useState(initial.date?.slice(5, 7) ?? '');
  const [text, setText] = useState(initial.text);
  const [companions, setCompanions] = useState(initial.companions ?? '');
  const [places, setPlaces] = useState(initial.places ?? '');
  const [errors, setErrors] = useState<PostcardError[]>([]);
  const [busy, setBusy] = useState(false);

  const now = new Date();
  const thisYear = now.getFullYear();
  const years: number[] = [];
  for (let y = thisYear; y >= FIRST_VISIT_YEAR_MIN; y -= 1) years.push(y);
  const monthName = (m: number) =>
    new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2000, m - 1, 1)),
    );
  /** Months still to come this year cannot be chosen. */
  const lastMonth = Number(year) === thisYear ? now.getMonth() + 1 : 12;
  const textCount = textLength(text.trim());
  const textTooLong = textCount > POSTCARD_TEXT_MAX_LENGTH;
  const placesTooLong = textLength(places.trim()) > POSTCARD_PLACES_MAX_LENGTH;

  const messageFor = (error: PostcardError) => {
    switch (error) {
      case 'text-too-long':
        return format(messages.memories.textTooLong, { max: POSTCARD_TEXT_MAX_LENGTH });
      case 'too-many-companions':
      case 'companion-too-long':
      case 'invalid-companions':
        return format(messages.memories.companionsError, {
          max: POSTCARD_COMPANIONS_MAX,
          length: POSTCARD_COMPANION_MAX_LENGTH,
        });
      case 'places-too-long':
        return format(messages.memories.placesTooLong, { max: POSTCARD_PLACES_MAX_LENGTH });
      case 'future-date':
        return messages.memories.futureDate;
      default:
        return undefined;
    }
  };
  const shown = [
    ...new Set(
      [
        ...errors,
        ...(textTooLong ? (['text-too-long'] as const) : []),
        ...(placesTooLong ? (['places-too-long'] as const) : []),
      ]
        .map(messageFor)
        .filter(Boolean),
    ),
  ];

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const date = year ? (month ? `${year}-${month}` : year) : undefined;
    const result = await onSubmit({
      text,
      ...(date ? { date } : {}),
      ...(companions.trim() ? { companions } : {}),
      ...(places.trim() ? { places } : {}),
    });
    setBusy(false);
    if (result) setErrors(result);
  }

  return (
    <form
      className={`${lists.edit} ${styles.form}`}
      aria-labelledby={titleId}
      onSubmit={(event) => void submit(event)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      <h3 id={titleId} className={lists.fromTextTitle}>
        {title}
      </h3>

      <fieldset className={styles.when}>
        <legend className={styles.legend}>
          {messages.memories.when}{' '}
          <span className={styles.optional}>({messages.memories.optional})</span>
        </legend>
        <label className={lists.field}>
          <span>{messages.memories.year}</span>
          <select
            className={styles.select}
            value={year}
            onChange={(event) => {
              setYear(event.target.value);
              if (!event.target.value) setMonth('');
            }}
          >
            <option value="">{messages.memories.noYear}</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <label className={lists.field}>
          <span>{messages.memories.month}</span>
          <select
            className={styles.select}
            value={month}
            disabled={!year}
            onChange={(event) => setMonth(event.target.value)}
          >
            <option value="">{messages.memories.noMonth}</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={String(m).padStart(2, '0')} disabled={m > lastMonth}>
                {monthName(m)}
              </option>
            ))}
          </select>
        </label>
      </fieldset>

      <label className={lists.field}>
        <span className={styles.labelRow}>
          <span>{messages.memories.text}</span>
          <span className={styles.count} data-over={textTooLong || undefined}>
            {format(messages.memories.count, { count: textCount, max: POSTCARD_TEXT_MAX_LENGTH })}
          </span>
        </span>
        <textarea
          className={lists.textarea}
          rows={5}
          value={text}
          required
          // The form opens because the user asked to write.
          autoFocus
          placeholder={messages.memories.textPlaceholder}
          aria-invalid={textTooLong || undefined}
          aria-describedby={shown.length ? errorId : undefined}
          onChange={(event) => setText(event.target.value)}
        />
      </label>

      <div className={styles.pair}>
        <label className={lists.field}>
          <span>
            {messages.memories.companions}{' '}
            <span className={styles.optional}>({messages.memories.optional})</span>
          </span>
          <input
            className={lists.input}
            value={companions}
            placeholder={messages.memories.companionsPlaceholder}
            autoComplete="off"
            onChange={(event) => setCompanions(event.target.value)}
          />
        </label>
        <label className={lists.field}>
          <span>
            {messages.memories.places}{' '}
            <span className={styles.optional}>({messages.memories.optional})</span>
          </span>
          <input
            className={lists.input}
            value={places}
            placeholder={messages.memories.placesPlaceholder}
            autoComplete="off"
            aria-invalid={placesTooLong || undefined}
            onChange={(event) => setPlaces(event.target.value)}
          />
        </label>
      </div>

      {shown.length > 0 && (
        <div id={errorId} className={lists.error} role="alert">
          {shown.map((message) => (
            <p key={message} className={styles.errorLine}>
              {message}
            </p>
          ))}
        </div>
      )}

      <div className={lists.editButtons}>
        <button type="button" className={lists.secondary} onClick={onCancel}>
          {messages.memories.cancel}
        </button>
        <button
          type="submit"
          className={lists.addButton}
          disabled={busy || !text.trim() || textTooLong || placesTooLong}
        >
          {messages.memories.save}
        </button>
      </div>
    </form>
  );
}

function PeopleIcon() {
  return (
    <svg viewBox="0 0 24 24" className={styles.icon} aria-hidden="true" focusable="false">
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
      <path d="M15.5 5.2a3 3 0 0 1 0 5.6M17.5 14.3c1.7.6 2.7 2.2 3 4.7" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" className={styles.icon} aria-hidden="true" focusable="false">
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  );
}
