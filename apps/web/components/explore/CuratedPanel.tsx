'use client';

import { useId, useState } from 'react';
import {
  findList,
  getCuratedLists,
  isSameItemName,
  mergeItems,
  newList,
  type CountryCode,
  type CuratedList,
  type TravelList,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { newId } from '../../lib/id';
import { useLocale, useMessages } from '../I18nProvider';
import lists from './ListsPanel.module.css';
import styles from './CuratedPanel.module.css';

/** "Son kontrol: Aralık 2026" from "2026-12". */
export function checkedMonth(checked: string, locale: string): string {
  const [year, month] = checked.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, 15)),
  );
}

/**
 * "Postcards önerileri" (Phase 2 spec §5.7): hand-written lists for the country. "Ekle" copies
 * one item into the user's own list, "Hepsini ekle" the whole list; items already there are
 * marked "Listende". Countries without curated lists show nothing.
 */
export function CuratedPanel({
  code,
  lists: mine,
  onSave,
}: {
  code: CountryCode;
  lists: readonly TravelList[];
  onSave: (list: TravelList) => Promise<boolean>;
}) {
  const messages = useMessages();
  const titleId = useId();
  const curated = getCuratedLists(code);
  if (curated.length === 0) return null;
  return (
    <section className={lists.card} aria-labelledby={titleId}>
      <h2 id={titleId} className={lists.title}>
        {messages.curated.title}
      </h2>
      {curated.map((list) => (
        <CuratedGroup key={list.kind} curated={list} mine={mine} onSave={onSave} />
      ))}
    </section>
  );
}

function CuratedGroup({
  curated,
  mine,
  onSave,
}: {
  curated: CuratedList;
  mine: readonly TravelList[];
  onSave: (list: TravelList) => Promise<boolean>;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const headingId = useId();
  const [added, setAdded] = useState<number>();
  const own = findList(mine, curated.countryCode, curated.kind);
  const inList = (name: string) => own?.items.some((item) => isSameItemName(item.name, name));
  const items = curated.items.map((item) => ({
    name: item.name[locale],
    ...(item.note ? { note: item.note[locale] } : {}),
  }));
  const missing = items.filter((item) => !inList(item.name));

  async function add(inputs: typeof items) {
    const now = new Date();
    const target =
      own ?? newList({ id: newId(), countryCode: curated.countryCode, kind: curated.kind }, now);
    const result = mergeItems(target, inputs, newId, now);
    if (result.added.length && (await onSave(result.list))) setAdded(result.added.length);
  }

  return (
    <div className={styles.group} aria-labelledby={headingId} role="group">
      <div className={styles.groupHead}>
        <h3 id={headingId} className={styles.groupTitle}>
          {messages.lists.kinds[curated.kind]}
        </h3>
        {missing.length > 1 && (
          <button type="button" className={lists.textLink} onClick={() => void add(missing)}>
            {messages.curated.addAll}
          </button>
        )}
      </div>
      <ul className={styles.items}>
        {items.map((item) => (
          <li key={item.name} className={styles.item}>
            <span className={lists.text}>
              <span className={lists.name}>{item.name}</span>
              {item.note && <span className={lists.note}>{item.note}</span>}
            </span>
            {inList(item.name) ? (
              <span className={styles.inList}>{messages.curated.inList}</span>
            ) : (
              <button
                type="button"
                className={styles.add}
                aria-label={format(messages.curated.addItem, { item: item.name })}
                onClick={() => void add([item])}
              >
                <span aria-hidden="true">+</span>
                <span className={styles.addLabel} aria-hidden="true">
                  {messages.curated.add}
                </span>
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className={styles.checked} role="status">
        {added
          ? format(messages.curated.added, { count: added })
          : format(messages.curated.checked, { month: checkedMonth(curated.checked, locale) })}
      </p>
    </div>
  );
}
