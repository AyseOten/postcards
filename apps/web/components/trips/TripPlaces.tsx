'use client';

import Link from 'next/link';
import {
  findList,
  getPlaceName,
  toggleDone,
  tripPlaces,
  type CountryCode,
  type ListKind,
  type TravelList,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { Flag } from '../Flag';
import { KindIcon } from '../lists/KindIcon';
import { useLocale, useMessages } from '../I18nProvider';
import styles from './TripPlaces.module.css';

type PlaceKind = Exclude<ListKind, 'route'>;

/**
 * "Yerler & alınacaklar" on a trip (the owner's 2026-12-10 web design): the Gezilecekler,
 * Yenecekler and Alınacaklar lists of the trip's countries, as rows with pastel icons and counts.
 * A row opens to its items, ticked here ("Gittim", "Yedim", "Aldım"); "+ Ekle" adds to a country's
 * list. These are the same lists as on the country page, where they are fully edited.
 */
export function TripPlaces({
  lists,
  countries,
  onSave,
}: {
  lists: readonly TravelList[];
  countries: readonly CountryCode[];
  /** The chosen stop's country (kept for the phone's add; the web adds on the country page). */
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
      </div>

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
