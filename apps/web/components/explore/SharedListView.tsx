'use client';

import Link from 'next/link';
import { useEffect, useId, useState } from 'react';
import {
  findList,
  getPlaceName,
  mergeItems,
  newList,
  routeDays,
  type ListItem,
  type SharedList,
  type TravelList,
} from '@postcards/core';
import type { ListsRepository } from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { newId, useBusy } from '@postcards/app';
import { listsRepository } from '../../lib/repositories';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import lists from './ListsPanel.module.css';
import routes from './RoutesEditor.module.css';
import styles from './SharedListView.module.css';
import { useLists } from '@postcards/app';

type Added =
  | { kind: 'items'; listId: string; ids: string[] }
  | { kind: 'route'; listId: string }
  | { kind: 'none' };

/**
 * A list or route opened from a link (Phase 2 spec §5.4): read-only, with "Listeme ekle". Opening
 * it changes nothing; only the button copies the items into the viewer's own lists.
 */
export function SharedListView({
  shared,
  repository = listsRepository,
}: {
  shared: SharedList;
  repository?: ListsRepository;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const titleId = useId();
  const { lists: mine, loaded, save, remove } = useLists(repository);
  const [added, setAdded] = useState<Added>();
  const country = getPlaceName(shared.countryCode)?.[locale] ?? shared.countryCode;
  const listName =
    shared.kind === 'route' ? (shared.title ?? '') : messages.lists.kinds[shared.kind];
  const pageHref = `/${locale}/explore/${shared.countryCode.toLowerCase()}`;
  const days = routeDays({
    items: shared.items.map((i, n) => ({ ...i, id: `${n}`, done: false })),
  });

  useEffect(() => {
    track({ name: 'list_opened', kind: shared.kind });
  }, [shared.kind]);

  /** One copy at a time: the button waits while it saves (2026-12-10). */
  const adding = useBusy();
  async function addToMine() {
    const now = new Date();
    if (shared.kind === 'route') {
      const route = newList(
        { id: newId(), countryCode: shared.countryCode, kind: 'route', title: shared.title },
        now,
      );
      const result = mergeItems(route, shared.items, newId, now);
      if (await save(result.list)) {
        setAdded({ kind: 'route', listId: result.list.id });
        track({ name: 'list_copied', kind: 'route' });
      }
      return;
    }
    const target =
      findList(mine, shared.countryCode, shared.kind) ??
      newList({ id: newId(), countryCode: shared.countryCode, kind: shared.kind }, now);
    const result = mergeItems(target, shared.items, newId, now);
    if (result.added.length === 0) {
      setAdded({ kind: 'none' });
      return;
    }
    if (await save(result.list)) {
      setAdded({ kind: 'items', listId: result.list.id, ids: result.added.map((i) => i.id) });
      track({ name: 'list_copied', kind: shared.kind });
    }
  }

  async function undo() {
    if (!added || added.kind === 'none') return;
    if (added.kind === 'route') {
      await remove(added.listId);
    } else {
      const current = mine.find((l) => l.id === added.listId);
      if (current) {
        const ids = new Set(added.ids);
        await save({
          ...current,
          items: current.items.filter((item: ListItem) => !ids.has(item.id)),
          updatedAt: new Date().toISOString(),
        } satisfies TravelList);
      }
    }
    setAdded(undefined);
  }

  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <header className={styles.header}>
        <span className={styles.flag} aria-hidden="true">
          <Flag code={shared.countryCode} />
        </span>
        <div>
          <p className={styles.kicker}>
            {shared.nickname
              ? format(messages.shared_list.byName, { name: shared.nickname })
              : messages.shared_list.byFriend}
          </p>
          <h1 id={titleId} className={styles.title}>
            {country} · {listName}
          </h1>
          <p className={styles.meta}>
            {shared.kind === 'route'
              ? [
                  format(messages.shared_list.stops, { count: shared.items.length }),
                  days ? format(messages.routes.daysValue, { count: days }) : '',
                ]
                  .filter(Boolean)
                  .join(' · ')
              : format(messages.shared_list.items, { count: shared.items.length })}
          </p>
        </div>
      </header>

      {shared.kind === 'route' ? (
        <ol className={routes.stops}>
          {shared.items.map((stop, index) => (
            <li key={`${stop.name}-${index}`} className={routes.stop}>
              <span className={routes.number} aria-hidden="true">
                {index + 1}
              </span>
              <div className={routes.stopBody}>
                <div className={lists.row}>
                  <div className={lists.text}>
                    <span className={lists.name}>
                      {stop.name}
                      {stop.days !== undefined && (
                        <span className={routes.days}>
                          {format(messages.routes.daysValue, { count: stop.days })}
                        </span>
                      )}
                    </span>
                    {stop.note && <span className={lists.note}>{stop.note}</span>}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <ol className={styles.items}>
          {shared.items.map((item, index) => (
            <li key={`${item.name}-${index}`}>
              <span className={styles.number} aria-hidden="true">
                {index + 1}
              </span>
              <span className={lists.text}>
                <span className={lists.name}>{item.name}</span>
                {item.note && <span className={lists.note}>{item.note}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className={styles.actions} role="status">
        {added && added.kind !== 'none' ? (
          <>
            <p className={styles.done}>
              {added.kind === 'route'
                ? messages.shared_list.addedRoute
                : format(messages.shared_list.added, { count: added.ids.length })}
            </p>
            <div className={lists.editButtons}>
              <button type="button" className={lists.secondary} onClick={() => void undo()}>
                {messages.map.undo}
              </button>
              <Link href={pageHref} className={lists.addButton}>
                {messages.shared_list.openMine}
              </Link>
            </div>
          </>
        ) : (
          <>
            {added?.kind === 'none' && (
              <p className={styles.done}>{messages.shared_list.allThere}</p>
            )}
            <p className={lists.help}>{messages.shared_list.hint}</p>
            <button
              type="button"
              className={lists.addButton}
              disabled={!loaded || adding.busy}
              aria-busy={adding.busy || undefined}
              onClick={() => void adding.run(addToMine)}
            >
              <span className={lists.plus} aria-hidden="true">
                <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                  <path d="M8 3.5v9M3.5 8h9" />
                </svg>
              </span>
              {messages.shared_list.addToMine}
            </button>
          </>
        )}
      </div>
    </article>
  );
}
