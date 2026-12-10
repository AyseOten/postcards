'use client';

import type { ReactNode } from 'react';
import { formatDateRange, formatShortRange } from '@postcards/app';
import {
  getPlaceName,
  stopArrivals,
  type CountryCode,
  type Trip,
  type TripStop,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { useLocale, useMessages } from '../I18nProvider';
import { RowMenu, type RowMenuItem } from './RowMenu';
import styles from './StopCard.module.css';

/** A stop card's photo: the country's free photo with the credit its licence asks (ADR 0022). */
export interface StopPhoto {
  src: string;
  srcSet?: string;
  focus?: string;
  author: string;
  licence: string;
  page: string;
}

/**
 * The stops as tabs (the owner's 2026-12-10 design): "1 · Lizbon · 7–12 May", the chosen one
 * filled; the add buttons beside them.
 */
export function StopTabs({
  trip,
  selected,
  onSelect,
  children,
}: {
  trip: Trip;
  selected: string | undefined;
  onSelect: (id: string) => void;
  /** "+ Durak ekle" and "+ Uçuş ekle". */
  children?: ReactNode;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  return (
    <div className={styles.tabsRow}>
      {trip.stops.length > 0 && (
        <div className={styles.tabs} role="tablist" aria-label={messages.trips.stopsLabel}>
          {trip.stops.map((stop, i) => (
            <button
              key={stop.id}
              type="button"
              role="tab"
              aria-selected={stop.id === selected}
              className={styles.tab}
              onClick={() => onSelect(stop.id)}
            >
              {[
                `${i + 1} · ${stop.place ?? name(stop.countryCode)}`,
                formatShortRange(locale, stop.arrival, stop.departure),
              ]
                .filter(Boolean)
                .join(' · ')}
            </button>
          ))}
        </div>
      )}
      <div className={styles.tabActions}>{children}</div>
    </div>
  );
}

/**
 * The chosen stop (the owner's 2026-12-10 design): its country's photo with how the traveller
 * came, its number, name, dates and country, a ⋯ menu, and the memories written there.
 */
export function StopCard({
  trip,
  stop,
  index,
  photo,
  menu,
  children,
}: {
  trip: Trip;
  stop: TripStop;
  index: number;
  photo: StopPhoto | undefined;
  menu: readonly RowMenuItem[];
  children?: ReactNode;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const flight = stopArrivals(trip).get(stop.id);
  const how = flight
    ? `✈ ${flight.from} → ${flight.to}`
    : stop.transport
      ? messages.trips.transports[stop.transport]
      : undefined;
  const nights =
    stop.arrival && stop.departure
      ? Math.round((Date.parse(stop.departure) - Date.parse(stop.arrival)) / 86_400_000)
      : undefined;
  const title = `${index + 1} · ${stop.place ?? name(stop.countryCode)}`;

  return (
    <section className={styles.card} aria-labelledby={`stop-${stop.id}`}>
      {photo && (
        <figure className={styles.photo}>
          {/* A remote, free photo; next/image would need every Commons host listed. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.src}
            srcSet={photo.srcSet}
            sizes="(min-width: 56rem) 40rem, 100vw"
            alt=""
            loading="lazy"
            style={photo.focus ? { objectPosition: photo.focus } : undefined}
          />
          {how && <span className={styles.badge}>{how}</span>}
          <figcaption className={styles.credit}>
            <a href={photo.page} target="_blank" rel="noreferrer">
              {format(messages.trips.photoCredit, {
                author: photo.author,
                licence: photo.licence,
              })}
            </a>
          </figcaption>
        </figure>
      )}
      <div className={styles.body}>
        <div className={styles.head}>
          <div className={styles.headText}>
            <h2 id={`stop-${stop.id}`} className={styles.title}>
              {title}
            </h2>
            <span className={styles.meta}>
              {[
                formatDateRange(locale, stop.arrival, stop.departure),
                nights ? format(messages.trips.nights, { count: nights }) : undefined,
                !photo ? how : undefined,
              ]
                .filter(Boolean)
                .join(' · ') || messages.trips.datesNone}
            </span>
          </div>
          <span className={styles.country}>{name(stop.countryCode)}</span>
          <RowMenu label={format(messages.trips.actions, { item: title })} items={menu} />
        </div>
        {children}
      </div>
    </section>
  );
}
