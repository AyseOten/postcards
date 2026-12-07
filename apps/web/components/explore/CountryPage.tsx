'use client';

import Link from 'next/link';
import {
  canRate,
  FIRST_VISIT_YEAR_MIN,
  getVisaTip,
  getMarkable,
  isSchengen,
  MARK_STATUSES,
  postcardsForCountry,
  visitYear,
  type CountryCode,
  type MarkStatus,
} from '@postcards/core';
import type { CountryFacts } from '@postcards/core/facts';
import type {
  ListsRepository,
  MarksRepository,
  PostcardsRepository,
  RatingsRepository,
} from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { photoSrcSet } from '../../lib/country-photo';
import { canGoBackInApp } from '../../lib/nav-history';
import {
  listsRepository,
  marksRepository,
  postcardsRepository,
  ratingsRepository,
} from '../../lib/repositories';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import { StatusIcon } from '../map/StatusIcon';
import { useMarks } from '../map/useMarks';
import styles from './CountryPage.module.css';
import { CuratedPanel } from './CuratedPanel';
import { ListsPanel } from './ListsPanel';
import { MemoriesPanel } from './MemoriesPanel';
import { RatingsPanel } from './RatingsPanel';
import { TipsPanel } from './TipsPanel';
import { useLists } from './useLists';
import { useMemories } from './useMemories';
import { useRatings } from './useRatings';

/** First-visit years to choose from, this year back to FIRST_VISIT_YEAR_MIN. */
const YEARS = Array.from(
  { length: new Date().getFullYear() - FIRST_VISIT_YEAR_MIN + 1 },
  (_, i) => new Date().getFullYear() - i,
);

/** The Turkish foreign ministry's consular site, with visa rules by country. */
const VISA_INFO_URL = 'https://www.konsolosluk.gov.tr/';

interface CountryPageProps {
  code: CountryCode;
  name: string;
  facts?: CountryFacts;
  marks?: MarksRepository;
  ratings?: RatingsRepository;
  lists?: ListsRepository;
  postcards?: PostcardsRepository;
}

/**
 * A country's own page in Explore (Phase 2 spec §5.1): the country, the user's status and
 * passport stamp, "Kısaca" and tips, their lists, ratings and memories.
 */
export function CountryPage({
  code,
  name,
  facts = {},
  marks: marksRepo = marksRepository,
  ratings: ratingsRepo = ratingsRepository,
  lists: listsRepo = listsRepository,
  postcards: postcardsRepo = postcardsRepository,
}: CountryPageProps) {
  const messages = useMessages();
  const locale = useLocale();
  const { byCode, loaded, setStatus, remove, saveDetails } = useMarks(marksRepo);
  const { ratings, loaded: ratingsLoaded, tap } = useRatings(ratingsRepo);
  const { lists, loaded: listsLoaded, save, remove: removeList } = useLists(listsRepo);
  const memories = useMemories(postcardsRepo);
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
      data-loaded={(loaded && ratingsLoaded && listsLoaded && memories.loaded) || undefined}
    >
      {/* A real "back": to the map, the Bu yıl card or a list, wherever the user came from
          (bug, 2026-12-07); a page opened on its own goes to Explore. */}
      <Link
        href={`/${locale}/explore`}
        className={styles.back}
        onClick={(event) => {
          if (canGoBackInApp()) {
            event.preventDefault();
            window.history.back();
          }
        }}
      >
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
        {facts.photo && (
          <figure className={styles.photo}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a Commons thumbnail; next/image optimisation would cost money on Vercel */}
            <img
              src={facts.photo.url}
              srcSet={photoSrcSet(facts.photo)}
              sizes="(min-width: 1200px) 1200px, 100vw"
              alt=""
              width={facts.photo.width}
              height={facts.photo.height}
              decoding="async"
              fetchPriority="high"
              style={{ objectPosition: facts.photo.focus }}
            />
            <figcaption>
              <a href={facts.photo.page} target="_blank" rel="noopener noreferrer">
                {format(messages.facts.photo, {
                  author: facts.photo.author,
                  licence: facts.photo.licence,
                })}
              </a>
            </figcaption>
          </figure>
        )}
        <div className={styles.body}>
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
                {isSchengen(code) && (
                  <span className={styles.chip}>{messages.detail.schengen}</span>
                )}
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
          {beenThere && mark && (
            <label className={styles.yearRow}>
              <span>{messages.detail.year}</span>
              <select
                className={styles.yearSelect}
                value={mark.firstVisitYear ?? ''}
                onChange={(event) =>
                  void saveDetails(
                    code,
                    event.target.value ? { firstVisitYear: Number(event.target.value) } : {},
                  )
                }
              >
                <option value="">{messages.detail.yearNone}</option>
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className={styles.essentials}>
            <Facts code={code} facts={facts} />
            <TipsPanel code={code} titleClass={styles.factsTitle} />
          </div>
        </div>
      </section>

      <div className={styles.lists}>
        {listsLoaded && (
          <ListsPanel code={code} lists={lists} onSave={save} onRemove={removeList} />
        )}
        {listsLoaded && <CuratedPanel code={code} lists={lists} onSave={save} />}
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
        {beenThere && memories.loaded && (
          <MemoriesPanel
            code={code}
            memories={postcardsForCountry(memories.memories, code)}
            firstVisitYear={mark?.firstVisitYear}
            saveFailed={memories.saveFailed}
            onSave={memories.save}
            onRemove={memories.remove}
          />
        )}
      </div>
    </div>
  );
}

/**
 * "Kısaca" (Phase 2 spec §5.1): what matters before going: the currency, from Wikidata, and the
 * visa for a Turkish passport, from the Postcards tips. Without a visa note, Turkish readers get
 * a link to the Turkish foreign ministry's travel pages.
 */
function Facts({ code, facts }: { code: CountryCode; facts: CountryFacts }) {
  const messages = useMessages();
  const locale = useLocale();
  const visa = getVisaTip(code);
  const currencyName = (currency: string) => {
    try {
      return new Intl.DisplayNames(locale, { type: 'currency' }).of(currency) ?? currency;
    } catch {
      return currency;
    }
  };
  const currencies = facts.currencies ?? [];
  if (currencies.length === 0 && !visa && locale !== 'tr') return null;
  return (
    <div className={styles.facts}>
      <h2 className={styles.factsTitle}>{messages.facts.title}</h2>
      <dl className={styles.factList}>
        {currencies.length > 0 && (
          <div className={styles.fact}>
            <dt>{messages.facts.currency}</dt>
            <dd>{currencies.map((c) => `${currencyName(c)} (${c})`).join(', ')}</dd>
          </div>
        )}
        {visa?.summary ? (
          <div className={styles.fact} data-kind="visa">
            <dt>{messages.facts.visa}</dt>
            <dd>
              {visa.summary[locale]}
              {visa.link && (
                <a href={visa.link} target="_blank" rel="noopener noreferrer">
                  {messages.curated.source}
                  <span aria-hidden="true"> ↗</span>
                </a>
              )}
            </dd>
          </div>
        ) : (
          locale === 'tr' && (
            <div className={styles.fact} data-kind="visa">
              <dt>{messages.facts.visa}</dt>
              <dd>
                <a href={VISA_INFO_URL} target="_blank" rel="noopener noreferrer">
                  {messages.facts.visaCheck}
                  <span aria-hidden="true"> ↗</span>
                </a>
              </dd>
            </div>
          )
        )}
      </dl>
    </div>
  );
}
