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
  type Collection,
  type Continent,
  type CountryCode,
  type MarkStatus,
} from '@postcards/core';
import type { MarksRepository, RatingsRepository } from '@postcards/data';
import { format } from '@postcards/i18n';
import { marksRepository, ratingsRepository } from '../../lib/repositories';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import { CountryDetail } from '../map/CountryDetail';
import { useMarks } from '../map/useMarks';
import { RatingIcon } from '../explore/RatingIcon';
import { useRatings } from '../explore/useRatings';
import styles from './PassportView.module.css';
import { PostageStamp } from './PostageStamp';
import { ShareCard } from './ShareCard';

/** Stamps shown before "Tüm damgaları göster": one row of five, as in the Stitch design. */
const STAMPS_PREVIEW = 5;

/** Collections in progress shown before "Tüm koleksiyonlar" (Stitch design, 2026-12-08). */
const COLLECTIONS_PREVIEW = 2;

/** Up to this many flags of countries still missing under a collection. */
const MISSING_FLAGS = 3;

/**
 * The Pasaport tab (SPEC.md §5.5): cover, numbers, stamps, the polar stamp and collections,
 * all computed from marks. Tapping a stamp opens the country detail (§5.2).
 */
export function PassportView({
  outlines,
  repository = marksRepository,
  ratingsRepo = ratingsRepository,
  children,
}: {
  /**
   * Codes that have an outline for their stamp (`/api/stamp/[code]`); the others, drawn as dots
   * on the map, show their flag. Every code when not given.
   */
  outlines?: readonly string[];
  repository?: MarksRepository;
  ratingsRepo?: RatingsRepository;
  /** Shown under the left column on wide screens and at the end on phones (the settings). */
  children?: ReactNode;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const outlineSet = useMemo(() => (outlines ? new Set(outlines) : undefined), [outlines]);
  const hasStampShape = (code: CountryCode) => !outlineSet || outlineSet.has(code);
  const { marks, byCode, loaded, setStatus, remove, saveDetails } = useMarks(repository);
  const { ratings } = useRatings(ratingsRepo);
  const favourites = useMemo(() => favouriteCountries(ratings, marks), [ratings, marks]);
  const [continent, setContinent] = useState<Continent | 'all'>('all');
  const [allStamps, setAllStamps] = useState(false);
  const [allCollections, setAllCollections] = useState(false);
  const [album, setAlbum] = useState<'earned' | 'locked'>('earned');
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
  /** "Kilitli": the countries marked "İstiyorum", newest first, as faded stamps (Stitch album). */
  const locked = [...marks]
    .filter((m) => m.status === 'wishlist')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const collectionName = (c: Collection) =>
    c.kind === 'region'
      ? messages.regions[c.id as keyof typeof messages.regions]
      : messages.collections[c.id as keyof typeof messages.collections];
  const ordered = [...collections].sort((a, b) => Number(b.completed) - Number(a.completed));
  /**
   * The design's short list: the latest completed collection, then the two closest to done.
   * "Tüm koleksiyonlar" shows them all.
   */
  const latestDone = collections
    .filter((c) => c.completed)
    .sort(
      (a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '') || b.target - a.target,
    )[0];
  const nearest = collections
    .filter((c) => !c.completed)
    .sort((a, b) => b.progress - a.progress)
    .slice(0, COLLECTIONS_PREVIEW);
  const preview = [...(latestDone ? [latestDone] : []), ...nearest];
  const shownCollections = allCollections ? ordered : preview;
  const missingContinents = CONTINENTS.filter((c) => !stats.continentsVisited.includes(c));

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
          <div className={styles.stampsHead}>
            <h2 id="stamps-title" className={styles.heading}>
              {format(messages.passport.stampsCount, { count: stamps.length })}
            </h2>
            <div className={styles.albumTabs} role="group" aria-label={messages.passport.albumTabs}>
              <button
                type="button"
                className={styles.albumTab}
                aria-pressed={album === 'earned'}
                onClick={() => setAlbum('earned')}
              >
                {messages.passport.earned} <span className={styles.count}>{stamps.length}</span>
              </button>
              <button
                type="button"
                className={styles.albumTab}
                aria-pressed={album === 'locked'}
                onClick={() => setAlbum('locked')}
              >
                {messages.passport.locked} <span className={styles.count}>{locked.length}</span>
              </button>
            </div>
          </div>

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

          {album === 'locked' ? (
            locked.length > 0 ? (
              <>
                <p className={styles.lockedHint}>
                  {format(messages.passport.lockedHint, { count: locked.length })}
                </p>
                <ul className={styles.stamps}>
                  {locked.map((mark) => (
                    <li key={mark.countryCode}>
                      <button
                        type="button"
                        className={styles.stamp}
                        aria-label={`${name(mark.countryCode)}, ${messages.status.wishlistShort}`}
                        onClick={() => setDetail(mark.countryCode)}
                      >
                        <span className={styles.stampShadow}>
                          <PostageStamp
                            code={mark.countryCode}
                            name={name(mark.countryCode)}
                            state="unvisited"
                            outline={hasStampShape(mark.countryCode)}
                          />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className={styles.lockedHint}>{messages.passport.lockedEmpty}</p>
            )
          ) : stamps.length > 0 ? (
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
                {(allStamps ? shown : shown.slice(0, STAMPS_PREVIEW)).map((stamp) => {
                  const mark = byCode.get(stamp.countryCode);
                  return (
                    <li key={stamp.countryCode}>
                      <button
                        type="button"
                        className={styles.stamp}
                        aria-label={[name(stamp.countryCode), mark?.firstVisitYear]
                          .filter(Boolean)
                          .join(', ')}
                        onClick={() => setDetail(stamp.countryCode)}
                      >
                        <span className={styles.stampShadow}>
                          <PostageStamp
                            code={stamp.countryCode}
                            name={name(stamp.countryCode)}
                            {...(mark?.firstVisitYear ? { year: mark.firstVisitYear } : {})}
                            lived={mark?.status === 'lived'}
                            outline={hasStampShape(stamp.countryCode)}
                          />
                        </span>
                        <span
                          className={styles.stampCaption}
                          data-status={mark?.status}
                          aria-hidden="true"
                        >
                          {[
                            mark?.status === 'lived'
                              ? messages.status.lived
                              : messages.status.visited,
                            mark?.firstVisitYear,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {shown.length > STAMPS_PREVIEW && (
                <button
                  type="button"
                  className={styles.showAll}
                  aria-expanded={allStamps}
                  onClick={() => setAllStamps((value) => !value)}
                >
                  {allStamps
                    ? messages.passport.showLess
                    : format(messages.passport.showAll, { count: shown.length })}
                </button>
              )}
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
            {shownCollections.map((c) => (
              <li
                key={c.id}
                className={styles.collection}
                data-completed={c.completed || undefined}
              >
                <div className={styles.collectionHead}>
                  <span className={styles.collectionName}>
                    {c.completed && (
                      <svg
                        className={styles.badge}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="m8 12.5 2.8 2.8L16.5 9.5" />
                      </svg>
                    )}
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
                {!c.completed && c.kind === 'continents' && missingContinents.length > 0 && (
                  <p className={styles.missingLine}>
                    {format(messages.passport.missingContinents, {
                      list: missingContinents.map((x) => messages.continents[x]).join(' · '),
                    })}
                  </p>
                )}
                {!c.completed && c.missing.length > 0 && (
                  <div className={styles.missing}>
                    <span className={styles.missingLabel}>{messages.passport.missing}</span>
                    <ul className={styles.missingFlags}>
                      {c.missing.slice(0, MISSING_FLAGS).map((code) => (
                        <li key={code}>
                          <Flag code={code} />
                          {name(code)}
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
          {ordered.length > preview.length && (
            <button
              type="button"
              className={styles.showAll}
              aria-expanded={allCollections}
              onClick={() => setAllCollections((value) => !value)}
            >
              {allCollections
                ? messages.passport.showLess
                : format(messages.passport.allCollections, { count: ordered.length })}
            </button>
          )}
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
          outline={hasStampShape(detail)}
        />
      )}
    </div>
  );
}
