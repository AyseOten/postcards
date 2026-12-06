'use client';

import Link from 'next/link';
import { useId, useMemo, useState } from 'react';
import { getPlaceName, isEmptyRating, searchMarkable, type CountryCode } from '@postcards/core';
import type { ListsRepository, RatingsRepository } from '@postcards/data';
import { format } from '@postcards/i18n';
import { listsRepository, ratingsRepository } from '../../lib/repositories';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import styles from './ExploreView.module.css';
import { useLists } from './useLists';
import { useRatings } from './useRatings';

/** Shown when the user has no lists yet: places people often plan for. */
const SUGGESTIONS: readonly CountryCode[] = ['JP', 'IT', 'ES', 'KR', 'US', 'AE'];
const MAX_RESULTS = 8;

interface MyCountry {
  code: CountryCode;
  lists: number;
  items: number;
  rated: boolean;
  updatedAt: string;
}

/**
 * The Explore tab (Phase 2 spec §5.6): search any country to open its page, and "Listelerim",
 * every country with a list or ratings, most recently changed first.
 */
export function ExploreView({
  lists: listsRepo = listsRepository,
  ratings: ratingsRepo = ratingsRepository,
}: {
  lists?: ListsRepository;
  ratings?: RatingsRepository;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const searchId = useId();
  const mineId = useId();
  const [query, setQuery] = useState('');
  const { lists, loaded } = useLists(listsRepo);
  const { ratings, loaded: ratingsLoaded } = useRatings(ratingsRepo);
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const href = (code: CountryCode) => `/${locale}/explore/${code.toLowerCase()}`;
  const results = query.trim() ? searchMarkable(query).slice(0, MAX_RESULTS) : [];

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

      <section className={styles.card} aria-labelledby={searchId}>
        <label id={searchId} htmlFor={`${searchId}-input`} className={styles.label}>
          {messages.explore.search}
        </label>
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
        {query.trim() &&
          (results.length === 0 ? (
            <p className={styles.muted}>{messages.explore.noResults}</p>
          ) : (
            <ul className={styles.results}>
              {results.map((country) => (
                <li key={country.code}>
                  <Link href={href(country.code)} className={styles.result}>
                    <span className={styles.flag} aria-hidden="true">
                      <Flag code={country.code} />
                    </span>
                    {name(country.code)}
                    <span className={styles.arrow} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ))}
      </section>

      <section className={styles.card} aria-labelledby={mineId}>
        <h2 id={mineId} className={styles.sectionTitle}>
          {messages.explore.mine}
        </h2>
        {loaded && ratingsLoaded && mine.length === 0 && (
          <>
            <p className={styles.muted}>{messages.explore.mineEmpty}</p>
            <ul className={styles.chips} aria-label={messages.explore.suggestions}>
              {SUGGESTIONS.map((code) => (
                <li key={code}>
                  <Link href={href(code)} className={styles.chip}>
                    <span className={styles.chipFlag} aria-hidden="true">
                      <Flag code={code} />
                    </span>
                    {name(code)}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        {mine.length > 0 && (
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
        )}
      </section>
    </div>
  );
}
