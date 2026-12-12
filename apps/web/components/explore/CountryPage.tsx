'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  canRate,
  convert,
  getSchengenVisaStats,
  SCHENGEN_VISA_STATS_SOURCE,
  getCuratedTips,
  getVisaTip,
  getMarkable,
  isSchengen,
  MARK_STATUSES,
  postcardsForCountry,
  visitYear,
  type CountryCode,
  type MarkStatus,
  tripOfMemory,
  type Postcard,
  autoTrip,
} from '@postcards/core';
import type { CountryFacts } from '@postcards/core/facts';
import type {
  CommunityRatingsRepository,
  ListsRepository,
  MarksRepository,
  PostcardsRepository,
  RatingsRepository,
  TripsRepository,
} from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { photoSrcSet } from '../../lib/country-photo';
import {
  communityRatingsRepository,
  listsRepository,
  marksRepository,
  postcardsRepository,
  ratingsRepository,
  tripsRepository,
} from '../../lib/repositories';
import { Flag } from '../Flag';
import { canGoBackInApp } from '../../lib/nav-history';
import { useLocale, useMessages } from '../I18nProvider';
import { StatusIcon } from '../map/StatusIcon';
import { useMarks } from '../map/useMarks';
import { money, useMoney, useTurkishVisaNotes } from '../useMoney';
import styles from './CountryPage.module.css';
import { checkedMonth } from './checked-month';
import { ListsPanel } from './ListsPanel';
import { MemoriesPanel } from './MemoriesPanel';
import { RatingsPanel } from './RatingsPanel';
import { TipsPanel } from './TipsPanel';
import { useLists } from '@postcards/app';
import { newId, useMemories, useTrips } from '@postcards/app';
import { useCommunityRatings, useRatings } from '@postcards/app';

/** The EU Delegation to Türkiye on the visa cascade for Turkish citizens (15 July 2025). */
const CASCADE_INFO_URL =
  'https://www.eeas.europa.eu/delegations/t%C3%BCrkiye/more-favourable-visa-rules-turkish-citizens-applying-schengen-visas_en';

/** The Turkish foreign ministry's consular site, with visa rules by country. */
const VISA_INFO_URL = 'https://www.konsolosluk.gov.tr/';

interface CountryPageProps {
  code: CountryCode;
  name: string;
  facts?: CountryFacts;
  marks?: MarksRepository;
  ratings?: RatingsRepository;
  community?: CommunityRatingsRepository;
  lists?: ListsRepository;
  postcards?: PostcardsRepository;
  trips?: TripsRepository;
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
  community: communityRepo = communityRatingsRepository,
  lists: listsRepo = listsRepository,
  postcards: postcardsRepo = postcardsRepository,
  trips: tripsRepo = tripsRepository,
}: CountryPageProps) {
  const messages = useMessages();
  const locale = useLocale();
  const { byCode, loaded, setStatus, remove } = useMarks(marksRepo);
  const { ratings, loaded: ratingsLoaded, tap } = useRatings(ratingsRepo);
  const community = useCommunityRatings(communityRepo, code);
  const { lists, loaded: listsLoaded, save, remove: removeList } = useLists(listsRepo);
  const memories = useMemories(postcardsRepo);
  const countryMemories = postcardsForCountry(memories.memories, code);
  // Memories are written in trips (2026-12-10); null: no first-visit years from this page.
  const { trips, loaded: tripsLoaded, save: saveTrip } = useTrips(tripsRepo, null);
  const router = useRouter();
  const hasTrip = trips.some((t) => t.stops.some((stop) => stop.countryCode === code));
  /** Adds the country's undated trip and opens its memory form (see MemoriesPanel). */
  async function startTrip() {
    const trip = autoTrip(code, trips, { trip: newId(), stop: newId() }, name, new Date());
    if (trip && (await saveTrip(trip))) {
      router.push(`/${locale}/trips/${trip.id}?memory=new#trip-memories`);
    }
  }
  const tripOf = (memory: Postcard) => {
    const trip = tripOfMemory(memory, trips);
    return trip ? { id: trip.id, title: trip.title } : undefined;
  };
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
      {/* Where the page sits (2026-12-08 design): "← Geri" first, a real back to the map, the
          Bu yıl card or a list, wherever the user came from (bug, 2026-12-07; a page opened on
          its own goes to Explore), then Keşfet / the continent / the country. */}
      <nav className={styles.crumbs} aria-label={messages.countryPage.crumbs}>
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
        <span className={styles.crumbTrail}>
          <Link href={`/${locale}/explore`} className={styles.crumbLink}>
            {messages.explore.title}
          </Link>
          {continent && (
            <>
              <span aria-hidden="true">/</span>
              <span>{messages.continents[continent]}</span>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span className={styles.crumbHere} aria-current="page">
            {name}
          </span>
        </span>
      </nav>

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
          {/* No "İlk ziyaret yılı" row here (2026-12-08 design): the year is set on the map's
              country card, in "Bu yıl" and through trips. */}
        </div>
      </section>

      <div className={styles.lists}>
        {/* "Kısaca" and "Bilmen gerekenler" in one card under the hero (2026-12-08 design). */}
        <section className={styles.essentials} aria-label={messages.facts.title}>
          <Facts code={code} facts={facts} />
          <TipsPanel code={code} titleClass={styles.sectionHeading} checkedLine={false} />
        </section>
        {listsLoaded && (
          <ListsPanel code={code} lists={lists} onSave={save} onRemove={removeList} />
        )}
      </div>

      <div className={styles.ratings}>
        <RatingsPanel
          rating={beenThere ? rating : undefined}
          canRate={beenThere}
          community={community}
          onTap={async (category, score) => {
            const setting = rating?.scores[category] !== score;
            const ok = await tap(code, category, score);
            if (ok && setting) track({ name: 'country_rated', category });
            return ok;
          }}
        />
        {/* For a country you have been to, or one that already has memories (2026-12-10: a
            memory added on an upcoming trip's page was hidden here). */}
        {memories.loaded && (beenThere || countryMemories.length > 0) && (
          <MemoriesPanel
            memories={countryMemories}
            tripOf={tripOf}
            {...(beenThere && tripsLoaded && !hasTrip
              ? { onStartTrip: () => void startTrip() }
              : {})}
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
  const currencyName = (currency: string) => {
    try {
      return new Intl.DisplayNames(locale, { type: 'currency' }).of(currency) ?? currency;
    } catch {
      return currency;
    }
  };
  const currencies = facts.currencies ?? [];
  const { home, rates } = useMoney();
  /** Visa, Schengen numbers and the cascade are for Turkish passports: only for visitors in TR. */
  const forTurkey = useTurkishVisaNotes();
  const visa = forTurkey ? getVisaTip(code) : undefined;
  const schengen = forTurkey ? getSchengenVisaStats(code) : undefined;
  const percent = (value: number) =>
    new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(value);
  /** "1 € = 41,23 ₺": the smallest round amount (1, 10, 100, 1000) worth at least 1 at home. */
  const rateLine = (currency: string) => {
    if (!rates || currency === home) return undefined;
    for (const unit of [1, 10, 100, 1000]) {
      const value = convert(unit, currency, home, rates);
      if (value === undefined) return undefined;
      if (value >= 1 || unit === 1000)
        return `${money(locale, unit, currency, 0)} = ${money(locale, value, home)}`;
    }
    return undefined;
  };
  const rateDate = rates
    ? new Date(`${rates.date}T12:00:00Z`).toLocaleDateString(locale, {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
      })
    : undefined;
  if (currencies.length === 0 && !visa && locale !== 'tr') return null;
  const lastChecked = getCuratedTips(code)
    .map((t) => t.checked)
    .sort()
    .at(-1);
  return (
    <div className={styles.facts}>
      {/* The title with the last check on the same line (2026-12-08 design). */}
      <div className={styles.factsHead}>
        <h2 className={styles.sectionHeading}>{messages.facts.title}</h2>
        {lastChecked && (
          <span className={styles.factsChecked}>
            {format(messages.curated.checked, { month: checkedMonth(lastChecked, locale) })}
          </span>
        )}
      </div>
      <dl className={styles.factList}>
        {currencies.length > 0 && (
          <div className={styles.fact}>
            <dt>{messages.facts.currency}</dt>
            <dd>
              <span className={styles.factValue}>
                {currencies
                  .map((c) =>
                    [`${currencyName(c)} (${c})`, rateLine(c)].filter(Boolean).join(' · '),
                  )
                  .join(', ')}
              </span>
              {rateDate && currencies.some((c) => rateLine(c)) && (
                <span className={styles.factNote}>
                  {format(messages.facts.rateNote, { date: rateDate })}
                </span>
              )}
            </dd>
          </div>
        )}
        {visa?.summary ? (
          <div className={styles.fact} data-kind="visa">
            <dt>{messages.facts.visa}</dt>
            <dd>
              <span className={styles.factValue}>{visa.summary[locale]}</span>
              {visa.link && (
                <a href={visa.link} target="_blank" rel="noopener noreferrer">
                  {messages.curated.source}
                  <span aria-hidden="true"> ↗</span>
                </a>
              )}
            </dd>
          </div>
        ) : (
          forTurkey && (
            <div className={styles.fact} data-kind="visa">
              <dt>{messages.facts.visa}</dt>
              <dd>
                {/* A Turkish ordinary passport needs a Schengen visa for every member. */}
                {isSchengen(code) && (
                  <span className={styles.factValue}>{messages.facts.schengenVisa}</span>
                )}
                <a href={VISA_INFO_URL} target="_blank" rel="noopener noreferrer">
                  {messages.facts.visaCheck}
                  <span aria-hidden="true"> ↗</span>
                </a>
              </dd>
            </div>
          )
        )}
        {schengen && (
          <div className={styles.fact} data-kind="schengen">
            <dt>{format(messages.facts.schengen, { year: schengen.year })}</dt>
            <dd>
              <span className={styles.factValue}>
                {format(messages.facts.schengenStats, {
                  share: percent(schengen.multipleEntryShare),
                  refusal: percent(schengen.refusalRate),
                })}
              </span>
              <a href={SCHENGEN_VISA_STATS_SOURCE.url} target="_blank" rel="noopener noreferrer">
                {format(messages.facts.schengenApplied, {
                  count: schengen.applied.toLocaleString(locale),
                })}
                <span aria-hidden="true"> ↗</span>
              </a>
            </dd>
          </div>
        )}
        {forTurkey && isSchengen(code) && (
          <div className={styles.fact} data-kind="cascade">
            <dt>{messages.facts.cascade}</dt>
            <dd>
              <span className={styles.factText}>{messages.facts.cascadeShort}</span>
              <a href={CASCADE_INFO_URL} target="_blank" rel="noopener noreferrer">
                {messages.curated.source}
                <span aria-hidden="true"> ↗</span>
              </a>
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}
