'use client';

import Link from 'next/link';
import {
  canRate,
  getMarkable,
  isSchengen,
  MARK_STATUSES,
  visitYear,
  type CountryCode,
  type MarkStatus,
} from '@postcards/core';
import type { ListsRepository, MarksRepository, RatingsRepository } from '@postcards/data';
import { track } from '../../lib/analytics';
import { listsRepository, marksRepository, ratingsRepository } from '../../lib/repositories';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import { StatusIcon } from '../map/StatusIcon';
import { useMarks } from '../map/useMarks';
import styles from './CountryPage.module.css';
import { CuratedPanel } from './CuratedPanel';
import { ListsPanel } from './ListsPanel';
import { RatingsPanel } from './RatingsPanel';
import { TipsPanel } from './TipsPanel';
import { useLists } from './useLists';
import { useRatings } from './useRatings';

interface CountryPageProps {
  code: CountryCode;
  name: string;
  marks?: MarksRepository;
  ratings?: RatingsRepository;
  lists?: ListsRepository;
}

/**
 * A country's own page in Explore (Phase 2 spec §5.1): the country, the user's status and
 * passport stamp, their ratings and their lists. Routes, tips and curated lists come later.
 */
export function CountryPage({
  code,
  name,
  marks: marksRepo = marksRepository,
  ratings: ratingsRepo = ratingsRepository,
  lists: listsRepo = listsRepository,
}: CountryPageProps) {
  const messages = useMessages();
  const locale = useLocale();
  const { byCode, loaded, setStatus, remove } = useMarks(marksRepo);
  const { ratings, loaded: ratingsLoaded, tap } = useRatings(ratingsRepo);
  const { lists, loaded: listsLoaded, save, remove: removeList } = useLists(listsRepo);
  const mark = byCode.get(code);
  const rating = ratings.find((r) => r.countryCode === code);
  const continent = getMarkable(code)?.continent;
  const beenThere = canRate(mark);
  const label = {
    visited: messages.status.visited,
    lived: messages.status.lived,
    wishlist: messages.status.wishlistShort,
  };

  function choose(status: MarkStatus) {
    if (mark?.status === status) {
      void remove(code);
      return;
    }
    void setStatus(code, status);
    track({ name: 'country_marked', status, source: 'country-page' });
  }

  return (
    <div
      className={styles.page}
      data-loaded={(loaded && ratingsLoaded && listsLoaded) || undefined}
    >
      <Link href={`/${locale}/explore`} className={styles.back}>
        <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">
          <path
            d="M15 5l-7 7 7 7"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {messages.countryPage.back}
      </Link>

      <section className={styles.header} aria-labelledby="country-title">
        <div className={styles.identity}>
          <span className={styles.flag} aria-hidden="true">
            <Flag code={code} />
          </span>
          <div className={styles.heading}>
            <h1 id="country-title" className={styles.title}>
              {name}
            </h1>
            <p className={styles.meta}>
              {continent && <span>{messages.continents[continent]}</span>}
              {isSchengen(code) && <span className={styles.chip}>{messages.detail.schengen}</span>}
            </p>
          </div>
          {beenThere && mark && (
            <span className={styles.stamp} data-status={mark.status} aria-hidden="true">
              <Flag code={code} />
              <span>{visitYear(mark)}</span>
            </span>
          )}
        </div>

        <div className={styles.statuses} role="group" aria-label={messages.detail.status}>
          {MARK_STATUSES.map((option) => (
            <button
              key={option}
              type="button"
              className={styles.status}
              data-status={option}
              aria-pressed={mark?.status === option}
              disabled={!loaded}
              onClick={() => choose(option)}
            >
              <StatusIcon status={option} />
              {label[option]}
            </button>
          ))}
        </div>
      </section>

      <div className={styles.lists}>
        {listsLoaded && (
          <ListsPanel code={code} lists={lists} onSave={save} onRemove={removeList} />
        )}
        {listsLoaded && <CuratedPanel code={code} lists={lists} onSave={save} />}
      </div>

      <div className={styles.tips}>
        <TipsPanel code={code} />
      </div>

      <div className={styles.ratings}>
        <RatingsPanel
          rating={beenThere ? rating : undefined}
          canRate={beenThere}
          onTap={async (category, score) => {
            const setting = rating?.scores[category] !== score;
            const ok = await tap(code, category, score);
            if (ok && setting) track({ name: 'country_rated', category });
            return ok;
          }}
        />
      </div>
    </div>
  );
}
