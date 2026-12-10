'use client';

import { useId, useState, type FormEvent } from 'react';
import {
  addItem,
  findList,
  getCuratedLists,
  isSameItemName,
  ITEM_NAME_MAX_LENGTH,
  ITEM_NOTE_MAX_LENGTH,
  itemLimit,
  itemsFromText,
  mergeItems,
  moveItem,
  newList,
  removeItem,
  restoreItem,
  toggleDone,
  updateItem,
  type CountryCode,
  type ListItem,
  type ListKind,
  type TravelList,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { newId } from '@postcards/app';
import { useLocale, useMessages } from '../I18nProvider';
import { UndoToast } from '../map/UndoToast';
import { RoutesEditor } from './RoutesEditor';
import { ShareListPanel } from './ShareListPanel';
import { KindIcon } from '../lists/KindIcon';
import styles from './ListsPanel.module.css';
import { BusyForm } from '../BusyForm';

type SingleKind = Exclude<ListKind, 'route'>;

interface ListsPanelProps {
  code: CountryCode;
  lists: readonly TravelList[];
  onSave: (list: TravelList) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
}

export interface Undo {
  text: string;
  /** Takes back only this change, keeping anything done since; gets the lists as they are now. */
  run: (lists: readonly TravelList[]) => void;
}

type Tab = SingleKind | 'route';

/**
 * "Listelerin" (Phase 2 spec §5.3): to buy, to eat, to see and do, one list each per country.
 * Add with one field and Enter; tick, edit, move and delete from a row's "⋯"; delete and bulk
 * adds can be undone; "Metinden ekle" turns pasted text into items.
 */
export function ListsPanel({ code, lists, onSave, onRemove }: ListsPanelProps) {
  const messages = useMessages();
  const titleId = useId();
  const [kind, setKind] = useState<Tab>('buy');
  const [undo, setUndo] = useState<Undo>();
  const list = kind === 'route' ? undefined : findList(lists, code, kind);
  const locale = useLocale();
  /** Postcards' picks for the open list, minus what is in it already (2026-12-08 design). */
  const suggestions =
    kind === 'route'
      ? []
      : (getCuratedLists(code)
          .find((c) => c.kind === kind)
          ?.items.map((item) => ({
            name: item.name[locale],
            ...(item.note ? { note: item.note[locale] } : {}),
          }))
          .filter((item) => !list?.items.some((i) => isSameItemName(i.name, item.name))) ?? []);
  const routes = lists.filter((l) => l.countryCode === code && l.kind === 'route');
  /** Undo for item changes: applies to the list as it is when undo is pressed. */
  const undoFor =
    (listId: string, apply: (current: TravelList, now: Date) => TravelList) =>
    (now: readonly TravelList[]) => {
      const current = now.find((l) => l.id === listId);
      if (current) void onSave(apply(current, new Date()));
    };

  /** The list to change: the stored one, or a new empty one for the first item. */
  const target = () =>
    list ??
    newList({ id: newId(), countryCode: code, kind: kind === 'route' ? 'buy' : kind }, new Date());

  return (
    <section id="lists" className={styles.card} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        {messages.lists.title}
      </h2>

      {/* The kinds as rows with icons and counts (2026-12-10 design, as on a trip's "Yerler &
          alınacaklar"); the chosen one opens its list below. */}
      <div className={styles.kinds} role="group" aria-label={messages.lists.title}>
        {(['see', 'eat', 'buy'] as const).map((option) => {
          const count = findList(lists, code, option)?.items.length ?? 0;
          return (
            <button
              key={option}
              type="button"
              className={styles.kind}
              aria-pressed={kind === option}
              onClick={() => setKind(option)}
            >
              <KindIcon kind={option} />
              <span className={styles.kindName}>{messages.lists.sections[option]}</span>
              {count > 0 && <span className={styles.count}>{count}</span>}
            </button>
          );
        })}
        <button
          type="button"
          className={styles.kind}
          aria-pressed={kind === 'route'}
          onClick={() => setKind('route')}
        >
          <KindIcon kind="route" />
          <span className={styles.kindName}>{messages.routes.tab}</span>
          {routes.length > 0 && <span className={styles.count}>{routes.length}</span>}
        </button>
      </div>

      {kind === 'route' ? (
        <RoutesEditor
          code={code}
          routes={routes}
          onSave={onSave}
          onRemove={onRemove}
          onUndoable={setUndo}
          undoFor={undoFor}
        />
      ) : (
        <ListEditor
          key={kind}
          kind={kind}
          list={list}
          suggestions={suggestions}
          onChange={(next) => onSave(next)}
          onRemoved={(listId, removed) =>
            setUndo({
              text: format(messages.lists.removed, { item: removed.item.name }),
              run: undoFor(listId, (current, now) => restoreItem(current, removed, now)),
            })
          }
          onBulk={(listId, added, text) => {
            const ids = new Set(added.map((item) => item.id));
            setUndo({
              text,
              run: undoFor(listId, (current, now) => ({
                ...current,
                items: current.items.filter((item) => !ids.has(item.id)),
                updatedAt: now.toISOString(),
              })),
            });
          }}
          target={target}
        />
      )}

      {undo && (
        <UndoToast
          text={undo.text}
          onDismiss={() => setUndo(undefined)}
          onUndo={() => {
            undo.run(lists);
            setUndo(undefined);
          }}
        />
      )}
    </section>
  );
}

function ListEditor({
  kind,
  list,
  suggestions = [],
  target,
  onChange,
  onRemoved,
  onBulk,
}: {
  kind: SingleKind;
  list: TravelList | undefined;
  /** Postcards' picks for this list not in it yet, shown as "+ item" chips (2026-12-08 design). */
  suggestions?: readonly { name: string; note?: string }[];
  target: () => TravelList;
  onChange: (list: TravelList) => Promise<boolean>;
  onRemoved: (listId: string, removed: { item: ListItem; index: number }) => void;
  onBulk: (listId: string, added: readonly ListItem[], text: string) => void;
}) {
  const messages = useMessages();
  const inputId = useId();
  const [name, setName] = useState('');
  const [open, setOpen] = useState<string>();
  const [editing, setEditing] = useState<string>();
  const [fromText, setFromText] = useState(false);
  const [sharing, setSharing] = useState(false);
  const items = list?.items ?? [];
  const max = itemLimit(kind);
  const full = items.length >= max;
  const tooLong = [...name.trim()].length > ITEM_NAME_MAX_LENGTH;

  async function add(event: FormEvent) {
    event.preventDefault();
    const result = addItem(target(), { name }, newId(), new Date());
    if (result.ok && (await onChange(result.list))) setName('');
  }

  return (
    <div className={styles.editor}>
      {items.length === 0 ? (
        suggestions.length === 0 && <p className={styles.empty}>{messages.lists.empty}</p>
      ) : (
        <ol className={styles.items}>
          {items.map((item, index) => (
            <li key={item.id} className={styles.item} data-done={item.done || undefined}>
              {editing === item.id && list ? (
                <EditItem
                  item={item}
                  onCancel={() => setEditing(undefined)}
                  onSave={async (input) => {
                    const result = updateItem(list, item.id, input, new Date());
                    if (result.ok && (await onChange(result.list))) setEditing(undefined);
                  }}
                />
              ) : (
                <>
                  <div className={styles.row}>
                    <button
                      type="button"
                      role="checkbox"
                      className={styles.tick}
                      aria-checked={item.done}
                      aria-label={`${messages.lists.done[kind]}: ${item.name}`}
                      onClick={() => list && void onChange(toggleDone(list, item.id, new Date()))}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    </button>
                    <div className={styles.text}>
                      <span className={styles.name}>{item.name}</span>
                      {item.note && <span className={styles.note}>{item.note}</span>}
                    </div>
                    <button
                      type="button"
                      className={styles.more}
                      aria-expanded={open === item.id}
                      aria-label={format(messages.lists.actions, { item: item.name })}
                      onClick={() => setOpen(open === item.id ? undefined : item.id)}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <circle cx="5" cy="12" r="1.6" />
                        <circle cx="12" cy="12" r="1.6" />
                        <circle cx="19" cy="12" r="1.6" />
                      </svg>
                    </button>
                  </div>
                  {open === item.id && list && (
                    <div className={styles.actions}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(item.id);
                          setOpen(undefined);
                        }}
                      >
                        {messages.lists.edit}
                      </button>
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() =>
                          void onChange(moveItem(list, item.id, index - 1, new Date()))
                        }
                      >
                        {messages.lists.up}
                      </button>
                      <button
                        type="button"
                        disabled={index === items.length - 1}
                        onClick={() =>
                          void onChange(moveItem(list, item.id, index + 1, new Date()))
                        }
                      >
                        {messages.lists.down}
                      </button>
                      <button
                        type="button"
                        data-danger
                        onClick={() => {
                          const { list: next, removed } = removeItem(list, item.id, new Date());
                          if (!removed) return;
                          setOpen(undefined);
                          void onChange(next).then((ok) => ok && onRemoved(list.id, removed));
                        }}
                      >
                        {messages.lists.remove}
                      </button>
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ol>
      )}

      <BusyForm className={styles.add} data-bar onSubmit={add}>
        <label htmlFor={inputId} className="visually-hidden">
          {format(messages.lists.addLabel, { list: messages.lists.kinds[kind] })}
        </label>
        <input
          id={inputId}
          className={styles.input}
          value={name}
          disabled={full}
          placeholder={messages.lists.placeholder[kind]}
          aria-invalid={tooLong || undefined}
          enterKeyHint="done"
          onChange={(event) => setName(event.target.value)}
        />
        <button
          type="submit"
          className={styles.addButton}
          disabled={full || !name.trim() || tooLong}
        >
          <span className={styles.plus} aria-hidden="true">
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M8 3.5v9M3.5 8h9" />
            </svg>
          </span>
          {messages.lists.add}
        </button>
      </BusyForm>
      {!full && suggestions.length > 0 && (
        <div className={styles.suggestions}>
          <p className={styles.suggestionsLabel}>{messages.lists.suggested}</p>
          <ul className={styles.suggestionChips}>
            {suggestions.map((item) => (
              <li key={item.name}>
                <button
                  type="button"
                  className={styles.suggestion}
                  aria-label={format(messages.curated.addItem, { item: item.name })}
                  onClick={() => {
                    const result = addItem(target(), item, newId(), new Date());
                    if (result.ok) void onChange(result.list);
                  }}
                >
                  <span aria-hidden="true">+ {item.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {full && <p className={styles.help}>{format(messages.lists.full, { max })}</p>}
      {tooLong && (
        <p className={styles.error}>
          {format(messages.lists.tooLong, { max: ITEM_NAME_MAX_LENGTH })}
        </p>
      )}

      <div className={styles.textLinks}>
        {!full && (
          <button
            type="button"
            className={styles.textLink}
            aria-expanded={fromText}
            onClick={() => {
              setFromText((value) => !value);
              setSharing(false);
            }}
          >
            {messages.lists.fromText.open}
          </button>
        )}
        {list && items.length > 0 && (
          <button
            type="button"
            className={styles.textLink}
            aria-expanded={sharing}
            onClick={() => {
              setSharing((value) => !value);
              setFromText(false);
            }}
          >
            {messages.share_list.open}
          </button>
        )}
      </div>
      {sharing && list && <ShareListPanel list={list} onClose={() => setSharing(false)} />}
      {fromText && (
        <FromText
          onCancel={() => setFromText(false)}
          onAdd={async (names) => {
            const before = target();
            const result = mergeItems(
              before,
              names.map((n) => ({ name: n })),
              newId,
              new Date(),
            );
            if (!result.added.length) return;
            if (!(await onChange(result.list))) return;
            setFromText(false);
            const parts = [format(messages.lists.fromText.added, { count: result.added.length })];
            if (result.duplicates) {
              parts.push(format(messages.lists.fromText.skipped, { count: result.duplicates }));
            }
            if (result.overLimit) {
              parts.push(format(messages.lists.fromText.overLimit, { count: result.overLimit }));
            }
            onBulk(result.list.id, result.added, parts.join(' · '));
          }}
        />
      )}
    </div>
  );
}

function EditItem({
  item,
  onSave,
  onCancel,
}: {
  item: ListItem;
  onSave: (input: { name: string; note?: string }) => Promise<void>;
  onCancel: () => void;
}) {
  const messages = useMessages();
  const [name, setName] = useState(item.name);
  const [note, setNote] = useState(item.note ?? '');
  const nameTooLong = [...name.trim()].length > ITEM_NAME_MAX_LENGTH;
  const noteTooLong = [...note.trim()].length > ITEM_NOTE_MAX_LENGTH;
  return (
    <BusyForm
      className={styles.edit}
      onSubmit={(event) => {
        event.preventDefault();
        return onSave({ name, ...(note.trim() ? { note } : {}) });
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      <label className={styles.field}>
        <span>{messages.lists.name}</span>
        <input
          className={styles.input}
          value={name}
          // The edit form replaces the row the user just chose to edit.
          autoFocus
          aria-invalid={nameTooLong || undefined}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <label className={styles.field}>
        <span>{messages.lists.note}</span>
        <input
          className={styles.input}
          value={note}
          placeholder={messages.lists.notePlaceholder}
          aria-invalid={noteTooLong || undefined}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
      {(nameTooLong || noteTooLong) && (
        <p className={styles.error}>
          {format(messages.lists.tooLong, {
            max: nameTooLong ? ITEM_NAME_MAX_LENGTH : ITEM_NOTE_MAX_LENGTH,
          })}
        </p>
      )}
      <div className={styles.editButtons}>
        <button type="button" className={styles.secondary} onClick={onCancel}>
          {messages.lists.cancel}
        </button>
        <button
          type="submit"
          className={styles.addButton}
          disabled={!name.trim() || nameTooLong || noteTooLong}
        >
          {messages.lists.save}
        </button>
      </div>
    </BusyForm>
  );
}

/** "Metinden ekle": paste, see the items, untick any, add them all at once. */
function FromText({
  onAdd,
  onCancel,
}: {
  onAdd: (names: string[]) => Promise<void>;
  onCancel: () => void;
}) {
  const messages = useMessages();
  const textId = useId();
  const previewId = useId();
  const [text, setText] = useState('');
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set());
  const names = itemsFromText(text);
  const chosen = names.filter((n) => !skipped.has(n));

  return (
    <div className={styles.fromText}>
      <label htmlFor={textId} className={styles.fromTextTitle}>
        {messages.lists.fromText.title}
      </label>
      <p className={styles.help}>{messages.lists.fromText.hint}</p>
      <textarea
        id={textId}
        className={styles.textarea}
        rows={5}
        value={text}
        placeholder={messages.lists.fromText.placeholder}
        onChange={(event) => {
          setText(event.target.value);
          setSkipped(new Set());
        }}
      />
      {text.trim() && (
        <>
          <p id={previewId} className={styles.previewTitle}>
            {messages.lists.fromText.preview}
          </p>
          {names.length === 0 ? (
            <p className={styles.help}>{messages.lists.fromText.none}</p>
          ) : (
            <ul className={styles.preview} aria-labelledby={previewId}>
              {names.map((n) => (
                <li key={n}>
                  <label>
                    <input
                      type="checkbox"
                      checked={!skipped.has(n)}
                      onChange={(event) => {
                        const next = new Set(skipped);
                        if (event.target.checked) next.delete(n);
                        else next.add(n);
                        setSkipped(next);
                      }}
                    />
                    <span>{n}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <div className={styles.editButtons}>
        <button type="button" className={styles.secondary} onClick={onCancel}>
          {messages.lists.cancel}
        </button>
        <button
          type="button"
          className={styles.addButton}
          disabled={chosen.length === 0}
          onClick={() => void onAdd(chosen)}
        >
          {format(messages.lists.fromText.submit, { count: chosen.length })}
        </button>
      </div>
    </div>
  );
}
