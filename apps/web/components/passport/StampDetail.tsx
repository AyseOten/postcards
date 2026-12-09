'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  getMarkable,
  getPlaceName,
  stampAlbum,
  tripCountries,
  type CountryCode,
} from '@postcards/core';
import type { MarksRepository, PostcardsRepository, TripsRepository } from '@postcards/data';
import { format } from '@postcards/i18n';
import { marksRepository, postcardsRepository, tripsRepository } from '../../lib/repositories';
import { nativeCountryName } from '../../lib/native-name';
import { useLocale, useMessages } from '../I18nProvider';
import { useMarks } from '../map/useMarks';
import { PostageStamp } from './PostageStamp';
import styles from './StampDetail.module.css';

/**
 * One stamp, large (Stitch design, 2026-12-09): the perforated stamp with the previous and next
 * ones a tap away, its status and year, how many trips and memories the country has, and a way
 * to its country page. A wished-for country shows its stamp faded, with what unlocks it.
 */
export function StampDetail({
  code,
  outlines,
  marks: marksRepo = marksRepository,
  trips: tripsRepo = tripsRepository,
  memories: memoriesRepo = postcardsRepository,
}: {
  code: CountryCode;
  /** Codes that have an outline; the others (dots on the map) show their code. */
  outlines: readonly string[];
  marks?: MarksRepository;
  trips?: TripsRepository;
  memories?: PostcardsRepository;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const router = useRouter();
  const { marks, byCode, loaded } = useMarks(marksRepo, null);
  const [counts, setCounts] = useState<{ trips: number; memories: number }>();

  useEffect(() => {
    let active = true;
    void Promise.all([tripsRepo.list(), memoriesRepo.list()]).then(([trips, memories]) => {
      if (!active) return;
      setCounts({
        trips: trips.filter((t) => tripCountries(t).includes(code)).length,
        memories: memories.filter((m) => m.countryCode === code).length,
      });
    });
    return () => {
      active = false;
    };
  }, [code, tripsRepo, memoriesRepo]);

  const album = useMemo(() => stampAlbum(marks), [marks]);
  const index = album.findIndex((s) => s.countryCode === code);
  const mark = byCode.get(code);
  const locked = !mark || mark.status === 'wishlist';
  const name = (c: CountryCode) => getPlaceName(c)?.[locale] ?? c;
  const href = (c: CountryCode) => `/${locale}/passport/${c.toLowerCase()}`;
  const go = (step: number) => {
    if (album.length < 2 || index < 0) return;
    const next = album[(index + step + album.length) % album.length];
    if (next) router.push(href(next.countryCode));
  };

  // ← and → move between stamps, as the buttons do.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const typing =
        event.target instanceof HTMLElement && event.target.closest('input, textarea, select');
      if (typing) return;
      if (event.key === 'ArrowLeft') go(-1);
      if (event.key === 'ArrowRight') go(1);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const native = nativeCountryName(code);
  const continent = getMarkable(code)?.continent;
  const statusText = locked
    ? messages.stampDetail.locked
    : [
        mark?.status === 'lived' ? messages.status.lived : messages.status.visited,
        mark?.firstVisitYear,
      ]
        .filter(Boolean)
        .join(' · ');

  return (
    <div className={styles.page} data-loaded={loaded || undefined}>
      <div className={styles.top}>
        <Link href={`/${locale}/passport`} className={styles.back}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M19 12H5m6-6-6 6 6 6" />
          </svg>
          {messages.stampDetail.back}
        </Link>
        {index >= 0 && (
          <span className={styles.counter}>
            {format(messages.stampDetail.counter, { index: index + 1, total: album.length })}
          </span>
        )}
      </div>

      <section className={styles.card} aria-labelledby="stamp-title">
        <div className={styles.stage}>
          <button
            type="button"
            className={styles.nav}
            aria-label={messages.stampDetail.previous}
            disabled={album.length < 2 || index < 0}
            onClick={() => go(-1)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="m15 6-6 6 6 6" />
            </svg>
          </button>
          <div className={styles.stamp} data-locked={locked || undefined}>
            <PostageStamp
              code={code}
              name={name(code)}
              {...(mark?.firstVisitYear ? { year: mark.firstVisitYear } : {})}
              lived={mark?.status === 'lived'}
              state={locked ? 'unvisited' : 'visited'}
              outline={outlines.includes(code)}
            />
          </div>
          <button
            type="button"
            className={styles.nav}
            aria-label={messages.stampDetail.next}
            disabled={album.length < 2 || index < 0}
            onClick={() => go(1)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </button>
        </div>

        <div className={styles.info}>
          <div className={styles.heading}>
            <span className={styles.status} data-locked={locked || undefined}>
              {statusText}
            </span>
            <h1 id="stamp-title" className={styles.title}>
              {name(code)}
            </h1>
            <p className={styles.subtitle}>
              {[native?.name, continent && messages.continents[continent]]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          {locked && <p className={styles.lockedNote}>{messages.stampDetail.lockedNote}</p>}

          <dl className={styles.stats}>
            <div>
              <dt>{messages.stampDetail.firstYear}</dt>
              <dd>{mark?.firstVisitYear ?? '–'}</dd>
            </div>
            <div>
              <dt>{messages.stampDetail.trips}</dt>
              <dd>{counts?.trips ?? '–'}</dd>
            </div>
            <div>
              <dt>{messages.stampDetail.memories}</dt>
              <dd>{counts?.memories ?? '–'}</dd>
            </div>
          </dl>

          <div className={styles.actions}>
            <Link href={`/${locale}/explore/${code.toLowerCase()}`} className={styles.primary}>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <circle cx="12" cy="12" r="9" />
                <path d="m15.5 8.5-2 5-5 2 2-5z" />
              </svg>
              {messages.stampDetail.countryPage}
            </Link>
          </div>

          {album.length > 1 && (
            <nav className={styles.strip} aria-label={messages.stampDetail.others}>
              <span className={styles.stripLabel}>{messages.stampDetail.others}</span>
              <ul>
                {album.map((stamp) => (
                  <li key={stamp.countryCode}>
                    <Link
                      href={href(stamp.countryCode)}
                      className={styles.chip}
                      aria-current={stamp.countryCode === code ? 'page' : undefined}
                      data-locked={stamp.locked || undefined}
                    >
                      {name(stamp.countryCode)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </section>
    </div>
  );
}
