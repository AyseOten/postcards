'use client';

import Link from 'next/link';
import { useId, useMemo, useState } from 'react';
import {
  FIRST_VISIT_YEAR_MIN,
  getYearSummary,
  type CountryCode,
  type CountryMark,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import styles from './ThisYear.module.css';

/** Flags shown before "+N"; the rest are counted. */
const MAX_FLAGS = 12;

interface ThisYearProps {
  marks: readonly CountryMark[];
  /** Sets a country's first-visit year from the card ("Yıl seç", 2026-12-08). */
  onSetYear?: (code: CountryCode, year: number) => void;
  /** False until the stored marks are read: no "none this year" flash. */
  loaded?: boolean;
  nameOf: (code: CountryCode) => string;
}

/**
 * "Bu yıl" card under the map: countries first visited this year, as flags. The year is the
 * first-visit year, or the year the country was marked when no year was entered (visitYear).
 */
export function ThisYear({ marks, nameOf, loaded = true, onSetYear }: ThisYearProps) {
  const messages = useMessages();
  const locale = useLocale();
  // The year is read once on the client, so a card left open over New Year keeps its year.
  const [year] = useState(() => new Date().getFullYear());
  const summary = useMemo(() => getYearSummary(marks, year), [marks, year]);
  const flags = summary.firstVisits.slice(-MAX_FLAGS).reverse();
  const hidden = summary.firstVisits.length - flags.length;
  // The countries counted by the year they were added: "Yıl seç" lists them with a year picker
  // right here (2026-12-08: opening one country page at random was confusing).
  const withoutYear = summary.firstVisits.filter(
    (code) => !marks.find((m) => m.countryCode === code)?.firstVisitYear,
  );
  const [picking, setPicking] = useState(false);
  const pickerId = useId();
  const years: number[] = [];
  for (let y = year; y >= FIRST_VISIT_YEAR_MIN; y -= 1) years.push(y);

  return (
    <section className={styles.card} aria-labelledby="this-year-title">
      <div className={styles.header}>
        <h2 id="this-year-title" className={styles.title}>
          {messages.year.title}
        </h2>
        <span className={styles.year}>{year}</span>
      </div>
      <p className={styles.subtitle}>{format(messages.year.subtitle, { year })}</p>

      {!loaded ? null : summary.firstVisits.length ? (
        <div className={styles.body}>
          <dl className={styles.numbers}>
            <div className={styles.item}>
              <dt className={styles.label}>{messages.year.newCountries}</dt>
              <dd className={styles.value}>+{summary.firstVisits.length}</dd>
            </div>
          </dl>
          <ul className={styles.flags}>
            {flags.map((code) => (
              <li key={code}>
                {/* Each flag opens its country page (tester idea, 2026-12-07). */}
                <Link
                  href={`/${locale}/explore/${code.toLowerCase()}`}
                  className={styles.flag}
                  title={nameOf(code)}
                >
                  <Flag code={code} />
                  <span className="visually-hidden">{nameOf(code)}</span>
                </Link>
              </li>
            ))}
            {hidden > 0 && <li className={styles.more}>+{hidden}</li>}
          </ul>
        </div>
      ) : (
        <p className={styles.none}>{messages.year.none}</p>
      )}
      {loaded && summary.byMarkedYear > 0 && (
        // A quiet footer (2026-12-08 design), not a grey banner; the link opens the first country
        // whose year is missing, where the first visit is chosen.
        <p className={styles.missing}>
          <span>{format(messages.year.byMarkedYear, { count: summary.byMarkedYear })}</span>
          {withoutYear.length > 0 && onSetYear && (
            <button
              type="button"
              className={styles.pickYear}
              aria-expanded={picking}
              aria-controls={pickerId}
              onClick={() => setPicking((v) => !v)}
            >
              {messages.year.pickYear}
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d={picking ? 'm4 10 4-4 4 4' : 'm4 6 4 4 4-4'} />
              </svg>
            </button>
          )}
        </p>
      )}
      {picking && withoutYear.length > 0 && onSetYear && (
        <ul id={pickerId} className={styles.picker}>
          {withoutYear.map((code) => (
            <li key={code} className={styles.pickRow}>
              <span className={styles.pickFlag} aria-hidden="true">
                <Flag code={code} />
              </span>
              <label className={styles.pickName} htmlFor={`${pickerId}-${code}`}>
                {nameOf(code)}
              </label>
              <select
                id={`${pickerId}-${code}`}
                className={styles.pickSelect}
                defaultValue=""
                onChange={(event) => {
                  if (event.target.value) onSetYear(code, Number(event.target.value));
                }}
              >
                <option value="">{messages.year.choose}</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
