'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import {
  CONTINENTS,
  favouriteCountries,
  getCollections,
  getMarkable,
  getPlaceName,
  getStamps,
  getTravelStats,
  isBeenThere,
  visitYear,
  type Collection,
  type Continent,
  type CountryCode,
  type MarkStatus,
} from '@postcards/core';
import type { MarksRepository, RatingsRepository } from '@postcards/data';
import { format } from '@postcards/i18n';
import { STAMP_INKS, type StampInkKey } from '@postcards/tokens';
import { marksRepository, ratingsRepository } from '../../lib/repositories';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import { CountryDetail } from '../map/CountryDetail';
import { StatusIcon } from '../map/StatusIcon';
import { useMarks } from '../map/useMarks';
import type { CardPhoto } from '../explore/ExploreView';
import { RatingIcon } from '../explore/RatingIcon';
import { useRatings } from '../explore/useRatings';
import styles from './PassportView.module.css';
import { ShareCard } from './ShareCard';

/** Up to this many flags of countries still missing under a collection. */
const MISSING_FLAGS = 5;

function hashCode(code: string): number {
  let hash = 0;
  for (const char of code) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return hash;
}

/**
 * The stamp's pastel ink (tokens STAMP_INKS), stable per country, like ink pads of different
 * colors. Neighbours in the grid rarely share one.
 */
export function stampInk(code: string): StampInkKey {
  return STAMP_INKS[(hashCode(code) * 7 + code.charCodeAt(1)) % STAMP_INKS.length] ?? 'blush';
}

/**
 * The Pasaport tab (SPEC.md §5.5): cover, numbers, stamps, the polar stamp and collections,
 * all computed from marks. Tapping a stamp opens the country detail (§5.2).
 */
export function PassportView({
  photos = {},
  repository = marksRepository,
  ratingsRepo = ratingsRepository,
  children,
}: {
  /** A small photo per country, drawn on its stamp (2026-12-07). */
  photos?: Readonly<Record<string, CardPhoto>>;
  repository?: MarksRepository;
  ratingsRepo?: RatingsRepository;
  /** Shown under the left column on wide screens and at the end on phones (the settings). */
  children?: ReactNode;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const { marks, byCode, loaded, setStatus, remove, saveDetails } = useMarks(repository);
  const { ratings } = useRatings(ratingsRepo);
  const favourites = useMemo(() => favouriteCountries(ratings, marks), [ratings, marks]);
  const [continent, setContinent] = useState<Continent | 'all'>('all');
  const [detail, setDetail] = useState<CountryCode>();
  const closeDetail = useCallback(() => setDetail(undefined), []);

  const stats = useMemo(() => getTravelStats(marks), [marks]);
  const collections = useMemo(() => getCollections(marks), [marks]);
  const stamps = useMemo(() => [...getStamps(marks)].reverse(), [marks]);
  const polar = marks.find((m) => m.countryCode === 'AQ' && isBeenThere(m));
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const date = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });

  const continentOf = (code: CountryCode) => getMarkable(code)?.continent;
  const counts = new Map<Continent, number>();
  for (const stamp of stamps) {
    const c = continentOf(stamp.countryCode);
    if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  const shown =
    continent === 'all' ? stamps : stamps.filter((s) => continentOf(s.countryCode) === continent);

  const collectionName = (c: Collection) =>
    c.kind === 'region'
      ? messages.regions[c.id as keyof typeof messages.regions]
      : messages.collections[c.id as keyof typeof messages.collections];
  const ordered = [...collections].sort((a, b) => Number(b.completed) - Number(a.completed));

  function choose(code: CountryCode, status: MarkStatus) {
    if (byCode.get(code)?.status === status) {
      void remove(code);
      setDetail(undefined);
    } else {
      void setStatus(code, status);
    }
  }

  const tiles = [
    stats.mostVisitedContinent && {
      label: messages.passport.mostContinent,
      value: messages.continents[stats.mostVisitedContinent],
    },
    stats.firstTripYear !== undefined && {
      label: messages.passport.firstTrip,
      value: String(stats.firstTripYear),
    },
    stats.latestCountry && {
      label: messages.passport.latest,
      value: name(stats.latestCountry),
      flag: stats.latestCountry,
    },
    { label: messages.passport.livedCount, value: number.format(stats.livedCount) },
    { label: messages.passport.wishlistCount, value: number.format(stats.wishlistCount) },
  ].filter(Boolean) as { label: string; value: string; flag?: string }[];

  return (
    <div className={styles.passport} data-loaded={loaded || undefined}>
      <div className={styles.side}>
        {/* 1. Cover */}
        <section className={styles.cover} aria-labelledby="passport-title">
          <h2 id="passport-title" className={styles.coverTitle}>
            {messages.passport.title}
          </h2>
          <p className={styles.titleStamp}>
            <span>{messages.titles[stats.title]}</span>
          </p>
          <dl className={styles.coverNumbers}>
            <div>
              <dt>{messages.stats.countries}</dt>
              <dd>{number.format(stats.countriesVisited)}</dd>
            </div>
            <div>
              <dt>{messages.stats.world}</dt>
              <dd>
                {format(messages.stats.worldValue, {
                  percent: number.format(Math.min(100, stats.worldPercent)),
                })}
              </dd>
            </div>
            <div>
              <dt>{messages.stats.continents}</dt>
              <dd>
                {format(messages.stats.continentsValue, {
                  count: stats.continentsVisited.length,
                  total: stats.continentTotal,
                })}
              </dd>
            </div>
          </dl>
        </section>

        {/* Share card (SPEC.md §5.6): once there is something to share. */}
        {stats.countriesVisited > 0 && <ShareCard marks={marks} />}

        {/* 2. Numbers */}
        <section className={styles.card} aria-labelledby="numbers-title">
          <h2 id="numbers-title" className={styles.heading}>
            {messages.passport.numbers}
          </h2>
          <dl className={styles.tiles}>
            {tiles.map((tile) => (
              <div key={tile.label} className={styles.tile}>
                <dt>{tile.label}</dt>
                <dd>
                  {tile.flag && <Flag code={tile.flag} />}
                  {tile.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Favourites from the user's own ratings (Phase 2 spec §5.2); hidden until there are some. */}
        {favourites.length > 0 && (
          <section className={styles.card} aria-labelledby="favourites-title">
            <h2 id="favourites-title" className={styles.heading}>
              {messages.favourites.title}
            </h2>
            <p className={styles.favouritesHint}>{messages.favourites.hint}</p>
            <ul className={styles.favourites}>
              {favourites.map((f) => (
                <li key={f.category}>
                  <Link
                    href={`/${locale}/explore/${f.countryCode.toLowerCase()}`}
                    className={styles.favourite}
                  >
                    <span className={styles.favouriteIcon} aria-hidden="true">
                      <RatingIcon category={f.category} />
                    </span>
                    <span className={styles.favouriteText}>
                      <span className={styles.favouriteCategory}>
                        {messages.ratings.categories[f.category]}
                      </span>
                      <span className={styles.favouriteCountry}>
                        <Flag code={f.countryCode} />
                        {name(f.countryCode)}
                      </span>
                    </span>
                    <span className={styles.favouriteScore}>
                      {format(messages.favourites.score, { score: f.score })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className={styles.main}>
        {/* 3–4. Stamps and the polar stamp */}
        <section className={styles.card} aria-labelledby="stamps-title">
          <h2 id="stamps-title" className={styles.heading}>
            {messages.passport.stamps} <span className={styles.count}>{stamps.length}</span>
          </h2>

          {polar && (
            <div className={styles.special} aria-label={messages.passport.special} role="group">
              <button type="button" className={styles.polar} onClick={() => setDetail('AQ')}>
                <span className={styles.polarRing} aria-hidden="true">
                  <Flag code="AQ" />
                </span>
                <span className={styles.polarText}>
                  <strong>{messages.passport.polar}</strong>
                  <span>{messages.passport.polarNote}</span>
                </span>
              </button>
            </div>
          )}

          {stamps.length > 0 ? (
            <>
              <div className={styles.filters} role="group" aria-label={messages.passport.filter}>
                {(['all', ...CONTINENTS.filter((c) => counts.has(c))] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={styles.filter}
                    aria-pressed={continent === c}
                    onClick={() => setContinent(c)}
                  >
                    {c === 'all' ? messages.passport.all : messages.continents[c]}{' '}
                    <span className={styles.count}>
                      {c === 'all' ? stamps.length : counts.get(c)}
                    </span>
                  </button>
                ))}
              </div>
              <ul className={styles.stamps}>
                {shown.map((stamp) => {
                  const mark = byCode.get(stamp.countryCode);
                  const year = mark ? visitYear(mark) : undefined;
                  return (
                    <li key={stamp.countryCode}>
                      <button
                        type="button"
                        className={styles.stamp}
                        data-status={mark?.status}
                        data-ink={stampInk(stamp.countryCode)}
                        aria-label={`${name(stamp.countryCode)}, ${year}`}
                        onClick={() => setDetail(stamp.countryCode)}
                      >
                        <span className={styles.stampPicture}>
                          {photos[stamp.countryCode] ? (
                            // eslint-disable-next-line @next/next/no-img-element -- a Commons thumbnail; next/image optimisation would cost money on Vercel
                            <img
                              src={photos[stamp.countryCode]?.src}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              style={{ objectPosition: photos[stamp.countryCode]?.focus }}
                            />
                          ) : (
                            <Flag code={stamp.countryCode} className={styles.stampBigFlag} />
                          )}
                          {/* The dated postmark over the corner, like a cancelled stamp. */}
                          <span className={styles.postmark} aria-hidden="true">
                            {mark?.status === 'lived' && (
                              <StatusIcon status="lived" className={styles.stampLived} />
                            )}
                            {year}
                          </span>
                        </span>
                        <span className={styles.stampCaption}>
                          <Flag code={stamp.countryCode} className={styles.stampFlag} />
                          <span className={styles.stampName}>{name(stamp.countryCode)}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            loaded && (
              <div className={styles.empty}>
                <span className={styles.emptyStamp} aria-hidden="true" />
                <p>{messages.passport.emptyStamps}</p>
                <Link href={`/${locale}`} className={styles.toMap}>
                  {messages.passport.toMap}
                </Link>
              </div>
            )
          )}
        </section>

        {/* 5. Collections */}
        <section className={styles.card} aria-labelledby="collections-title">
          <h2 id="collections-title" className={styles.heading}>
            {messages.passport.collections}
          </h2>
          <ul className={styles.collections}>
            {ordered.map((c) => (
              <li
                key={c.id}
                className={styles.collection}
                data-completed={c.completed || undefined}
              >
                <div className={styles.collectionHead}>
                  <span className={styles.collectionName}>
                    {c.completed && <span className={styles.badge} aria-hidden="true" />}
                    {collectionName(c)}
                  </span>
                  <span className={styles.progressText}>
                    {format(messages.passport.progress, { current: c.current, total: c.target })}
                  </span>
                </div>
                <span
                  className={styles.bar}
                  aria-hidden="true"
                  style={{ ['--progress' as string]: `${c.progress * 100}%` }}
                />
                {c.completed && c.completedAt && (
                  <p className={styles.completed}>
                    {format(messages.passport.completedOn, {
                      date: date.format(new Date(c.completedAt)),
                    })}
                  </p>
                )}
                {!c.completed && c.missing.length > 0 && (
                  <div className={styles.missing}>
                    <span className={styles.missingLabel}>{messages.passport.missing}</span>
                    <ul className={styles.missingFlags}>
                      {c.missing.slice(0, MISSING_FLAGS).map((code) => (
                        <li key={code} title={name(code)}>
                          <Flag code={code} />
                          <span className="visually-hidden">{name(code)}</span>
                        </li>
                      ))}
                      {c.missing.length > MISSING_FLAGS && (
                        <li className={styles.more}>
                          {format(messages.passport.more, {
                            count: c.missing.length - MISSING_FLAGS,
                          })}
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {children && <div className={styles.extra}>{children}</div>}

      {detail && (
        <CountryDetail
          key={detail}
          code={detail}
          name={name(detail)}
          mark={byCode.get(detail)}
          onChoose={(status) => choose(detail, status)}
          onSave={(details) => saveDetails(detail, details)}
          onClose={closeDetail}
        />
      )}
    </div>
  );
}
