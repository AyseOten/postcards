'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { newId } from '@postcards/app';
import {
  addItem,
  findList,
  getPlaceName,
  newList,
  toggleDone,
  tripPlaces,
  type CountryCode,
  type ListKind,
  type TravelList,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { BusyForm } from '../BusyForm';
import { Flag } from '../Flag';
import { KindIcon } from '../lists/KindIcon';
import { useLocale, useMessages } from '../I18nProvider';
import styles from './TripPlaces.module.css';

type PlaceKind = Exclude<ListKind, 'route'>;
const KINDS: readonly PlaceKind[] = ['see', 'eat', 'buy'];

/**
 * "Yerler & alınacaklar" on a trip (the owner's 2026-12-10 web design): the Gezilecekler,
 * Yenecekler and Alınacaklar lists of the trip's countries, as rows with pastel icons and counts.
 * A row opens to its items, ticked here ("Gittim", "Yedim", "Aldım"); "+ Ekle" adds to a country's
 * list. These are the same lists as on the country page, where they are fully edited.
 */
export function TripPlaces({
  lists,
  countries,
  country: preferred,
  onSave,
}: {
  lists: readonly TravelList[];
  countries: readonly CountryCode[];
  /** The chosen stop's country: where "+ Ekle" adds first. */
  country?: CountryCode;
  onSave: (list: TravelList) => Promise<boolean>;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const t = messages.trips;
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const groups = tripPlaces(lists, countries);
  const total = groups.reduce((sum, g) => sum + g.items.length, 0);
  const withLists = countries.filter((code) =>
    groups.some((g) => g.items.some((i) => i.countryCode === code)),
  );
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  const [kind, setKind] = useState<PlaceKind>('see');
  // The user's choice in the form; otherwise the chosen stop's country, which follows the tabs.
  const [code, setCode] = useState<CountryCode>();
  const target =
    code && countries.includes(code)
      ? code
      : preferred && countries.includes(preferred)
        ? preferred
        : countries[0];

  async function add(event: FormEvent) {
    event.preventDefault();
    if (!target || !text.trim()) return;
    const now = new Date();
    const list =
      findList(lists, target, kind) ?? newList({ id: newId(), countryCode: target, kind }, now);
    const result = addItem(list, { name: text }, newId(), now);
    if (result.ok && (await onSave(result.list))) setText('');
  }

  function tick(countryCode: CountryCode, kindOf: PlaceKind, itemId: string) {
    const list = findList(lists, countryCode, kindOf);
    if (list) void onSave(toggleDone(list, itemId, new Date()));
  }

  return (
    <section className={styles.card} aria-labelledby="trip-places">
      <div className={styles.head}>
        <div className={styles.headText}>
          <h2 id="trip-places" className={styles.title}>
            {t.placesTitle}
          </h2>
          {total > 0 && (
            <span className={styles.meta}>
              {format(t.placesMeta, { count: total, places: withLists.map(name).join(', ') })}
            </span>
          )}
          {/* Said plainly (2026-12-10): these are the country's lists, not a list of this trip. */}
          <span className={styles.meta}>{t.placesHint}</span>
        </div>
        {countries.length > 0 && !adding && (
          <button type="button" className={styles.add} onClick={() => setAdding(true)}>
            + {t.placesAdd}
          </button>
        )}
      </div>

      {adding && target && (
        <BusyForm className={styles.form} onSubmit={add} aria-label={t.placesAdd}>
          <input
            className={styles.input}
            value={text}
            maxLength={80}
            placeholder={messages.lists.placeholder[kind]}
            aria-label={t.placesName}
            autoFocus
            onChange={(event) => setText(event.target.value)}
          />
          <select
            className={styles.select}
            value={kind}
            aria-label={t.placesKind}
            onChange={(event) => setKind(event.target.value as PlaceKind)}
          >
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {messages.lists.kinds[k]}
              </option>
            ))}
          </select>
          {countries.length > 1 && (
            <select
              className={styles.select}
              value={target}
              aria-label={t.placesCountry}
              onChange={(event) => setCode(event.target.value as CountryCode)}
            >
              {countries.map((c) => (
                <option key={c} value={c}>
                  {name(c)}
                </option>
              ))}
            </select>
          )}
          <button type="submit" className={styles.save} disabled={!text.trim()}>
            {t.placesAdd}
          </button>
          <button type="button" className={styles.cancel} onClick={() => setAdding(false)}>
            {t.cancel}
          </button>
        </BusyForm>
      )}

      {groups.length === 0 ? (
        <p className={styles.meta}>{t.placesEmpty}</p>
      ) : (
        <ul className={styles.kinds}>
          {groups.map((group) => {
            const open = group.items.filter((i) => !i.item.done).length;
            return (
              <li key={group.kind}>
                <details className={styles.kind}>
                  <summary className={styles.summary}>
                    <KindIcon kind={group.kind} />
                    <span className={styles.kindName}>{messages.lists.sections[group.kind]}</span>
                    <span className={styles.count}>
                      {open < group.items.length
                        ? `${open}/${group.items.length}`
                        : group.items.length}
                    </span>
                  </summary>
                  <ul className={styles.items}>
                    {group.items.map(({ countryCode, item }) => (
                      <li key={item.id}>
                        <label className={styles.item} data-done={item.done || undefined}>
                          <input
                            type="checkbox"
                            checked={item.done}
                            onChange={() => tick(countryCode, group.kind, item.id)}
                          />
                          <span className={styles.flag} title={name(countryCode)}>
                            <Flag code={countryCode} />
                          </span>
                          <span>{item.name}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            );
          })}
        </ul>
      )}
      <div className={styles.links}>
        {countries.map((c) => (
          <Link
            key={c}
            href={`/${locale}/explore/${c.toLowerCase()}#lists`}
            className={styles.link}
          >
            {format(t.placesOpen, { country: name(c) })}
            <span aria-hidden="true"> ›</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
