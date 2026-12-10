'use client';

import { useId, useState, type FormEvent } from 'react';
import {
  tripFromRoute,
  addItem,
  cleanText,
  ITEM_NAME_MAX_LENGTH,
  ITEM_NOTE_MAX_LENGTH,
  itemLimit,
  moveItem,
  newList,
  removeItem,
  restoreItem,
  ROUTE_STOP_DAYS_MAX,
  ROUTE_STOP_DAYS_MIN,
  ROUTE_TITLE_MAX_LENGTH,
  routeDays,
  updateItem,
  type CountryCode,
  type ItemInput,
  type ListItem,
  type TravelList,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { newId } from '@postcards/app';
import { useRouter } from 'next/navigation';
import { tripsRepository } from '../../lib/repositories';
import { useLocale, useMessages } from '../I18nProvider';
import type { Undo } from './ListsPanel';
import lists from './ListsPanel.module.css';
import styles from './RoutesEditor.module.css';
import { ShareListPanel } from './ShareListPanel';

const DAY_OPTIONS = Array.from(
  { length: ROUTE_STOP_DAYS_MAX - ROUTE_STOP_DAYS_MIN + 1 },
  (_, i) => ROUTE_STOP_DAYS_MIN + i,
);
const length = (text: string) => [...text.trim()].length;

interface RoutesEditorProps {
  code: CountryCode;
  routes: readonly TravelList[];
  onSave: (list: TravelList) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
  onUndoable: (undo: Undo) => void;
  undoFor: (listId: string, apply: (current: TravelList, now: Date) => TravelList) => Undo['run'];
}

/**
 * "Rotalar" (Phase 2 spec §5.3a): named routes with ordered stops and days, drawn as a dashed
 * route with numbered stamps, e.g. "Endülüs: Madrid → Granada → Córdoba → Sevilla · 7 gün".
 */
export function RoutesEditor({
  code,
  routes,
  onSave,
  onRemove,
  onUndoable,
  undoFor,
}: RoutesEditorProps) {
  const messages = useMessages();
  const titleId = useId();
  const [title, setTitle] = useState('');
  const tooLong = length(title) > ROUTE_TITLE_MAX_LENGTH;

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!cleanText(title) || tooLong) return;
    const route = newList({ id: newId(), countryCode: code, kind: 'route', title }, new Date());
    if (await onSave(route)) setTitle('');
  }

  return (
    <div className={lists.editor}>
      {routes.length === 0 && <p className={lists.empty}>{messages.routes.empty}</p>}

      {routes.map((route) => (
        <RouteCard
          key={route.id}
          route={route}
          onSave={onSave}
          onRemoveStop={(removed) =>
            onUndoable({
              text: format(messages.lists.removed, { item: removed.item.name }),
              run: undoFor(route.id, (current, now) => restoreItem(current, removed, now)),
            })
          }
          onRemoveRoute={async () => {
            if (!(await onRemove(route.id))) return;
            onUndoable({
              text: format(messages.routes.removedRoute, { route: route.title ?? '' }),
              run: () => void onSave({ ...route, updatedAt: new Date().toISOString() }),
            });
          }}
        />
      ))}

      <form className={styles.create} onSubmit={(event) => void create(event)}>
        <label htmlFor={titleId} className={styles.createLabel}>
          {messages.routes.newTitle}
        </label>
        <div className={lists.add} data-bar>
          <input
            id={titleId}
            className={lists.input}
            value={title}
            placeholder={messages.routes.titlePlaceholder}
            aria-invalid={tooLong || undefined}
            enterKeyHint="done"
            onChange={(event) => setTitle(event.target.value)}
          />
          <button type="submit" className={lists.addButton} disabled={!cleanText(title) || tooLong}>
            <span className={lists.plus} aria-hidden="true">
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="M8 3.5v9M3.5 8h9" />
              </svg>
            </span>
            {messages.routes.create}
          </button>
        </div>
        {tooLong && (
          <p className={lists.error}>
            {format(messages.routes.titleTooLong, { max: ROUTE_TITLE_MAX_LENGTH })}
          </p>
        )}
      </form>
    </div>
  );
}

function RouteCard({
  route,
  onSave,
  onRemoveStop,
  onRemoveRoute,
}: {
  route: TravelList;
  onSave: (list: TravelList) => Promise<boolean>;
  onRemoveStop: (removed: { item: ListItem; index: number }) => void;
  onRemoveRoute: () => Promise<void>;
}) {
  const messages = useMessages();
  const headingId = useId();
  const [menu, setMenu] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [open, setOpen] = useState<string>();
  const [editing, setEditing] = useState<string>();
  const name = route.title ?? '';
  const stops = route.items;
  const days = routeDays(route);
  const max = itemLimit('route');
  const summary = days
    ? format(messages.routes.summary, { stops: stops.length, days })
    : format(messages.routes.summaryNoDays, { stops: stops.length });

  return (
    <article className={styles.route} aria-labelledby={headingId}>
      <header className={styles.header}>
        {renaming ? (
          <RenameRoute
            title={name}
            onCancel={() => setRenaming(false)}
            onSave={async (title) => {
              if (await onSave({ ...route, title, updatedAt: new Date().toISOString() })) {
                setRenaming(false);
              }
            }}
          />
        ) : (
          <>
            <div className={styles.heading}>
              <h3 id={headingId} className={styles.title}>
                {name}
              </h3>
              <p className={styles.summary}>
                <svg
                  viewBox="0 0 24 24"
                  width="14"
                  height="14"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path
                    d="M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
                {stops.length === 0 ? messages.routes.noStops : summary}
              </p>
            </div>
            <button
              type="button"
              className={lists.more}
              aria-expanded={menu}
              aria-label={format(messages.routes.actions, { route: name })}
              onClick={() => setMenu((value) => !value)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <circle cx="5" cy="12" r="1.6" />
                <circle cx="12" cy="12" r="1.6" />
                <circle cx="19" cy="12" r="1.6" />
              </svg>
            </button>
          </>
        )}
      </header>
      {menu && !renaming && (
        <div className={`${lists.actions} ${styles.routeActions}`}>
          <button
            type="button"
            onClick={() => {
              setRenaming(true);
              setMenu(false);
            }}
          >
            {messages.routes.rename}
          </button>
          {stops.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSharing(true);
                setMenu(false);
              }}
            >
              {messages.share_list.open}
            </button>
          )}
          <button type="button" data-danger onClick={() => void onRemoveRoute()}>
            {messages.routes.removeRoute}
          </button>
        </div>
      )}
      {sharing && <ShareListPanel list={route} onClose={() => setSharing(false)} />}

      {stops.length > 0 && (
        <ol className={styles.stops}>
          {stops.map((stop, index) => (
            <li key={stop.id} className={styles.stop}>
              <span className={styles.number} aria-hidden="true">
                {index + 1}
              </span>
              {editing === stop.id ? (
                <StopForm
                  initial={stop}
                  submitLabel={messages.lists.save}
                  onCancel={() => setEditing(undefined)}
                  onSubmit={async (input) => {
                    const result = updateItem(route, stop.id, input, new Date());
                    const ok = result.ok && (await onSave(result.list));
                    if (ok) setEditing(undefined);
                    return ok;
                  }}
                />
              ) : (
                <div className={styles.stopBody}>
                  <div className={lists.row}>
                    <div className={lists.text}>
                      <span className={lists.name}>
                        <span className="visually-hidden">
                          {format(messages.routes.stopNumber, { number: index + 1 })}:{' '}
                        </span>
                        {stop.name}
                        {stop.days !== undefined && (
                          <span className={styles.days}>
                            {format(messages.routes.daysValue, { count: stop.days })}
                          </span>
                        )}
                      </span>
                      {stop.note && <span className={lists.note}>{stop.note}</span>}
                    </div>
                    <button
                      type="button"
                      className={lists.more}
                      aria-expanded={open === stop.id}
                      aria-label={format(messages.lists.actions, { item: stop.name })}
                      onClick={() => setOpen(open === stop.id ? undefined : stop.id)}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <circle cx="5" cy="12" r="1.6" />
                        <circle cx="12" cy="12" r="1.6" />
                        <circle cx="19" cy="12" r="1.6" />
                      </svg>
                    </button>
                  </div>
                  {open === stop.id && (
                    <div className={`${lists.actions} ${styles.stopActions}`}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(stop.id);
                          setOpen(undefined);
                        }}
                      >
                        {messages.lists.edit}
                      </button>
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => void onSave(moveItem(route, stop.id, index - 1, new Date()))}
                      >
                        {messages.lists.up}
                      </button>
                      <button
                        type="button"
                        disabled={index === stops.length - 1}
                        onClick={() => void onSave(moveItem(route, stop.id, index + 1, new Date()))}
                      >
                        {messages.lists.down}
                      </button>
                      <button
                        type="button"
                        data-danger
                        onClick={() => {
                          const { list: next, removed } = removeItem(route, stop.id, new Date());
                          if (!removed) return;
                          setOpen(undefined);
                          void onSave(next).then((ok) => ok && onRemoveStop(removed));
                        }}
                      >
                        {messages.lists.remove}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}

      {stops.length >= max ? (
        <p className={lists.help}>{format(messages.routes.full, { max })}</p>
      ) : (
        <StopForm
          compact
          label={format(messages.routes.stopLabel, { route: name })}
          submitLabel={messages.lists.add}
          onSubmit={async (input) => {
            const result = addItem(route, input, newId(), new Date());
            return result.ok && (await onSave(result.list));
          }}
        />
      )}
      {stops.length > 0 && <RouteToTrip route={route} />}
    </article>
  );
}

/**
 * "Seyahate dönüştür" (2026-12-09, product owner): makes a trip from the route idea and opens
 * it. A start date is optional; with one, each stop is dated from its days. Dates, flights and
 * spending can then be added on the trip page. The route idea stays.
 */
function RouteToTrip({ route }: { route: TravelList }) {
  const messages = useMessages();
  const locale = useLocale();
  const router = useRouter();
  const dateId = useId();
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState('');
  const [failed, setFailed] = useState(false);

  async function create(event: FormEvent) {
    event.preventDefault();
    const trip = tripFromRoute(
      route,
      { trip: newId(), stop: newId },
      new Date(),
      start || undefined,
    );
    if (!trip) return;
    try {
      await tripsRepository.upsert(trip);
      router.push(`/${locale}/trips/${trip.id}`);
    } catch {
      setFailed(true);
    }
  }

  if (!open)
    return (
      <button type="button" className={styles.toTrip} onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M2.5 13.5 21 6l-5.5 13-3-6.5z" />
        </svg>
        {messages.routes.toTrip}
      </button>
    );

  return (
    <form className={styles.toTripForm} onSubmit={(event) => void create(event)}>
      <label htmlFor={dateId} className={styles.toTripLabel}>
        {messages.routes.toTripStart}
      </label>
      <input
        id={dateId}
        type="date"
        className={lists.input}
        value={start}
        onChange={(event) => setStart(event.target.value)}
      />
      <p className={lists.help}>{messages.routes.toTripHint}</p>
      <div className={styles.toTripButtons}>
        <button type="submit" className={styles.toTripCreate}>
          {messages.routes.toTripCreate}
        </button>
        <button type="button" className={styles.toTripCancel} onClick={() => setOpen(false)}>
          {messages.lists.cancel}
        </button>
      </div>
      {failed && (
        <p className={lists.error} role="alert">
          {messages.routes.toTripFailed}
        </p>
      )}
    </form>
  );
}

/** A stop's name, days and (when editing) note. The compact form adds a new stop. */
function StopForm({
  initial,
  compact = false,
  label,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: ListItem;
  compact?: boolean;
  label?: string;
  submitLabel: string;
  onSubmit: (input: ItemInput) => Promise<boolean>;
  onCancel?: () => void;
}) {
  const messages = useMessages();
  const nameId = useId();
  const daysId = useId();
  const [name, setName] = useState(initial?.name ?? '');
  const [days, setDays] = useState(initial?.days ? String(initial.days) : '');
  const [note, setNote] = useState(initial?.note ?? '');
  const nameTooLong = length(name) > ITEM_NAME_MAX_LENGTH;
  const noteTooLong = length(note) > ITEM_NOTE_MAX_LENGTH;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const done = await onSubmit({
      name,
      ...(days ? { days: Number(days) } : {}),
      ...(note.trim() ? { note } : {}),
    });
    if (compact && done) {
      setName('');
      setDays('');
    }
  }

  const daysSelect = (
    <span className={styles.daysField}>
      <label htmlFor={daysId} className={compact ? 'visually-hidden' : undefined}>
        {messages.routes.days}
      </label>
      <select
        id={daysId}
        className={styles.select}
        value={days}
        onChange={(event) => setDays(event.target.value)}
      >
        <option value="">{compact ? messages.routes.days : messages.routes.daysNone}</option>
        {DAY_OPTIONS.map((d) => (
          <option key={d} value={d}>
            {format(messages.routes.daysValue, { count: d })}
          </option>
        ))}
      </select>
    </span>
  );

  if (compact) {
    return (
      <form
        className={`${lists.add} ${styles.addStop}`}
        data-bar
        onSubmit={(event) => void submit(event)}
      >
        <label htmlFor={nameId} className="visually-hidden">
          {label}
        </label>
        <input
          id={nameId}
          className={lists.input}
          value={name}
          placeholder={messages.routes.stopPlaceholder}
          aria-invalid={nameTooLong || undefined}
          enterKeyHint="done"
          onChange={(event) => setName(event.target.value)}
        />
        {daysSelect}
        <button type="submit" className={lists.addButton} disabled={!name.trim() || nameTooLong}>
          <span className={lists.plus} aria-hidden="true">
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M8 3.5v9M3.5 8h9" />
            </svg>
          </span>
          {submitLabel}
        </button>
      </form>
    );
  }

  return (
    <form
      className={lists.edit}
      onSubmit={(event) => void submit(event)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onCancel?.();
        }
      }}
    >
      <label className={lists.field}>
        <span>{messages.lists.name}</span>
        <input
          className={lists.input}
          value={name}
          autoFocus
          aria-invalid={nameTooLong || undefined}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <div className={lists.field}>{daysSelect}</div>
      <label className={lists.field}>
        <span>{messages.lists.note}</span>
        <input
          className={lists.input}
          value={note}
          placeholder={messages.lists.notePlaceholder}
          aria-invalid={noteTooLong || undefined}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
      {(nameTooLong || noteTooLong) && (
        <p className={lists.error}>
          {format(messages.lists.tooLong, {
            max: nameTooLong ? ITEM_NAME_MAX_LENGTH : ITEM_NOTE_MAX_LENGTH,
          })}
        </p>
      )}
      <div className={lists.editButtons}>
        <button type="button" className={lists.secondary} onClick={onCancel}>
          {messages.lists.cancel}
        </button>
        <button
          type="submit"
          className={lists.addButton}
          disabled={!name.trim() || nameTooLong || noteTooLong}
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

function RenameRoute({
  title,
  onSave,
  onCancel,
}: {
  title: string;
  onSave: (title: string) => Promise<void>;
  onCancel: () => void;
}) {
  const messages = useMessages();
  const [value, setValue] = useState(title);
  const tooLong = length(value) > ROUTE_TITLE_MAX_LENGTH;
  return (
    <form
      className={`${lists.add} ${styles.rename}`}
      data-bar
      onSubmit={(event) => {
        event.preventDefault();
        if (cleanText(value) && !tooLong) void onSave(cleanText(value));
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      <label className="visually-hidden" htmlFor="rename-route">
        {messages.routes.titleLabel}
      </label>
      <input
        id="rename-route"
        className={lists.input}
        value={value}
        autoFocus
        aria-invalid={tooLong || undefined}
        onChange={(event) => setValue(event.target.value)}
      />
      <button type="button" className={lists.secondary} onClick={onCancel}>
        {messages.lists.cancel}
      </button>
      <button type="submit" className={lists.addButton} disabled={!cleanText(value) || tooLong}>
        {messages.lists.save}
      </button>
    </form>
  );
}
