'use client';

import Link from 'next/link';
import { useId, useMemo, useState } from 'react';
import {
  CONTINENTS,
  getPlaceName,
  isEmptyRating,
  listMarkable,
  searchMarkable,
  type Continent,
  type CountryCode,
} from '@postcards/core';
import type { ListsRepository, RatingsRepository } from '@postcards/data';
import { format } from '@postcards/i18n';
import { listsRepository, ratingsRepository } from '../../lib/repositories';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import styles from './ExploreView.module.css';
import { useLists } from './useLists';
import { useRatings } from './useRatings';

/** A country card's photo: a small Commons copy, and where to crop it (`CountryPhoto.focus`). */
export interface CardPhoto {
  src: string;
  focus?: string;
}

interface MyCountry {
  code: CountryCode;
  lists: number;
  items: number;
  rated: boolean;
  updatedAt: string;
}

/**
 * The Explore tab (Phase 2 spec §5.6): every country as a card with its photo and name, filtered
 * by search and continent (2026-12-07), and "Listelerim", the countries with a list or ratings,
 * most recently changed first.
 */
export function ExploreView({
  photos = {},
  lists: listsRepo = listsRepository,
  ratings: ratingsRepo = ratingsRepository,
}: {
  /** A small photo per country code (from the facts, on the server). */
  photos?: Readonly<Record<string, CardPhoto>>;
  lists?: ListsRepository;
  ratings?: RatingsRepository;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const searchId = useId();
  const mineId = useId();
  const allId = useId();
  const [query, setQuery] = useState('');
  const [continent, setContinent] = useState<Continent>();
  const { lists, loaded } = useLists(listsRepo);
  const { ratings, loaded: ratingsLoaded } = useRatings(ratingsRepo);
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const href = (code: CountryCode) => `/${locale}/explore/${code.toLowerCase()}`;
  const searching = query.trim().length > 0;

  /** All countries A–Z in the user's language, or the search matches in their order. */
  const countries = useMemo(() => {
    const found = searching
      ? searchMarkable(query)
      : [...listMarkable()].sort((a, b) =>
          (getPlaceName(a.code)?.[locale] ?? a.code).localeCompare(
            getPlaceName(b.code)?.[locale] ?? b.code,
            locale,
          ),
        );
    return continent ? found.filter((c) => c.continent === continent) : found;
  }, [query, searching, continent, locale]);

  const mine = useMemo(() => {
    const byCode = new Map<CountryCode, MyCountry>();
    const entry = (code: CountryCode) => {
      const existing = byCode.get(code);
      if (existing) return existing;
      const created = { code, lists: 0, items: 0, rated: false, updatedAt: '' };
      byCode.set(code, created);
      return created;
    };
    for (const list of lists) {
      if (list.items.length === 0 && list.kind !== 'route') continue;
      const e = entry(list.countryCode);
      e.lists += 1;
      e.items += list.items.length;
      if (list.updatedAt > e.updatedAt) e.updatedAt = list.updatedAt;
    }
    for (const rating of ratings) {
      if (isEmptyRating(rating)) continue;
      const e = entry(rating.countryCode);
      e.rated = true;
      if (rating.updatedAt > e.updatedAt) e.updatedAt = rating.updatedAt;
    }
    return [...byCode.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [lists, ratings]);

  return (
    <div className={styles.explore} data-loaded={(loaded && ratingsLoaded) || undefined}>
      <header className={styles.header}>
        <h1 className={styles.title}>{messages.explore.title}</h1>
        <p className={styles.intro}>{messages.explore.intro}</p>
      </header>

      <section className={styles.toolbar} aria-labelledby={searchId}>
        <label id={searchId} htmlFor={`${searchId}-input`} className="visually-hidden">
          {messages.explore.search}
        </label>
        <div className={styles.searchBox}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
          </svg>
          <input
            id={`${searchId}-input`}
            type="search"
            className={styles.search}
            value={query}
            placeholder={messages.explore.searchPlaceholder}
            autoComplete="off"
            enterKeyHint="search"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className={styles.filters} role="group" aria-label={messages.explore.continents}>
          <button
            type="button"
            className={styles.filter}
            aria-pressed={!continent}
            onClick={() => setContinent(undefined)}
          >
            {messages.explore.allContinents}
          </button>
          {CONTINENTS.map((option) => (
            <button
              key={option}
              type="button"
              className={styles.filter}
              aria-pressed={continent === option}
              onClick={() => setContinent(continent === option ? undefined : option)}
            >
              {messages.continents[option]}
            </button>
          ))}
        </div>
      </section>

      {!searching && mine.length > 0 && (
        <section className={styles.card} aria-labelledby={mineId}>
          <h2 id={mineId} className={styles.sectionTitle}>
            {messages.explore.mine}
          </h2>
          <ul className={styles.mine}>
            {mine.map((country) => (
              <li key={country.code}>
                <Link href={href(country.code)} className={styles.row}>
                  <span className={styles.flag} aria-hidden="true">
                    <Flag code={country.code} />
                  </span>
                  <span className={styles.rowText}>
                    <span className={styles.rowName}>{name(country.code)}</span>
                    <span className={styles.rowMeta}>
                      {[
                        country.lists > 0 &&
                          format(messages.explore.lists, { count: country.lists }),
                        country.items > 0 &&
                          format(messages.explore.items, { count: country.items }),
                        country.rated && messages.explore.rated,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <span className={styles.arrow} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.all} aria-labelledby={allId}>
        <div className={styles.allHead}>
          <h2 id={allId} className={styles.sectionTitle}>
            {searching ? messages.explore.results : messages.explore.all}
          </h2>
          <span className={styles.count} role="status">
            {format(messages.explore.count, { count: countries.length })}
          </span>
        </div>
        {countries.length === 0 ? (
          <p className={styles.muted}>{messages.explore.noResults}</p>
        ) : (
          <ul className={styles.grid}>
            {countries.map((country) => (
              <li key={country.code}>
                <Link href={href(country.code)} className={styles.countryCard}>
                  <span className={styles.photo} data-empty={!photos[country.code] || undefined}>
                    {photos[country.code] ? (
                      // eslint-disable-next-line @next/next/no-img-element -- a Commons thumbnail; next/image optimisation would cost money on Vercel
                      <img
                        src={photos[country.code]?.src}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        style={{ objectPosition: photos[country.code]?.focus }}
                      />
                    ) : (
                      <span className={styles.bigFlag} aria-hidden="true">
                        <Flag code={country.code} />
                      </span>
                    )}
                  </span>
                  <span className={styles.cardText}>
                    <span className={styles.cardFlag} aria-hidden="true">
                      <Flag code={country.code} />
                    </span>
                    <span className={styles.cardName}>{name(country.code)}</span>
                  </span>
                  <span className={styles.cardMeta}>{messages.continents[country.continent]}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
