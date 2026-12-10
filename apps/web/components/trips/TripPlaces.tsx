'use client';

import Link from 'next/link';
import { getPlaceName, tripPlaces, type CountryCode, type TravelList } from '@postcards/core';
import { format } from '@postcards/i18n';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import styles from './TripPlaces.module.css';

/**
 * "Yerler & alınacaklar" on a trip (the owner's 2026-12-10 web design): the Gezilecekler,
 * Yenecekler and Alınacaklar lists of the trip's countries, each kind opening to its items; a
 * link per country leads to its lists on the country page, where they are edited.
 */
export function TripPlaces({
  lists,
  countries,
}: {
  lists: readonly TravelList[];
  countries: readonly CountryCode[];
}) {
  const messages = useMessages();
  const locale = useLocale();
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const groups = tripPlaces(lists, countries);
  const total = groups.reduce((sum, g) => sum + g.items.length, 0);
  const withLists = countries.filter((code) =>
    groups.some((g) => g.items.some((i) => i.countryCode === code)),
  );

  return (
    <section className={styles.card} aria-labelledby="trip-places">
      <div className={styles.head}>
        <h2 id="trip-places" className={styles.title}>
          {messages.trips.placesTitle}
        </h2>
        {total > 0 && (
          <span className={styles.meta}>
            {format(messages.trips.placesMeta, {
              count: total,
              places: withLists.map(name).join(', '),
            })}
          </span>
        )}
      </div>
      {groups.length === 0 ? (
        <p className={styles.meta}>{messages.trips.placesEmpty}</p>
      ) : (
        <ul className={styles.kinds}>
          {groups.map((group) => (
            <li key={group.kind}>
              <details className={styles.kind}>
                <summary className={styles.summary}>
                  <span className={styles.icon} data-kind={group.kind} aria-hidden="true" />
                  <span className={styles.kindName}>{messages.lists.kinds[group.kind]}</span>
                  <span className={styles.count}>{group.items.length}</span>
                </summary>
                <ul className={styles.items}>
                  {group.items.map(({ countryCode, item }) => (
                    <li key={item.id} className={styles.item} data-done={item.done || undefined}>
                      <span className={styles.flag} aria-label={name(countryCode)}>
                        <Flag code={countryCode} />
                      </span>
                      {item.name}
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      )}
      <div className={styles.links}>
        {countries.map((code) => (
          <Link
            key={code}
            href={`/${locale}/explore/${code.toLowerCase()}#lists`}
            className={styles.link}
          >
            {format(messages.trips.placesOpen, { country: name(code) })}
            <span aria-hidden="true"> ›</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
