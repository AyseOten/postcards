'use client';

import { useId, useMemo, useState } from 'react';
import {
  type Continent,
  MARK_STATUSES,
  CONTINENTS,
  getContinentProgress,
  getMarkableByContinent,
  searchMarkable,
  type Country,
  type CountryCode,
  type CountryMark,
  type MarkStatus,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { Flag } from '../Flag';
import { useLocale, useMessages } from '../I18nProvider';
import styles from './CountryList.module.css';
import { StatusIcon } from './StatusIcon';

/** A small progress ring for a continent heading: visited / total. Decorative. */
function ContinentRing({ share }: { share: number }) {
  return (
    <svg className={styles.ring} viewBox="0 0 36 36" aria-hidden="true" focusable="false">
      <circle className={styles.ringTrack} cx="18" cy="18" r="14" pathLength="100" />
      {share > 0 && (
        <circle
          className={styles.ringValue}
          cx="18"
          cy="18"
          r="14"
          pathLength="100"
          strokeDasharray={`${Math.max(share, 3)} 100`}
        />
      )}
    </svg>
  );
}

export type ListFilter = 'all' | MarkStatus;
const FILTERS: readonly ListFilter[] = ['all', 'visited', 'lived', 'wishlist'];

interface CountryListProps {
  /** The status filter; the map above shows the same countries (2026-12-10, the owner). */
  filter: ListFilter;
  onFilter: (filter: ListFilter) => void;
  marks: readonly CountryMark[];
  byCode: ReadonlyMap<CountryCode, CountryMark>;
  query: string;
  selected?: CountryCode;
  /** Opens the status menu next to the row. */
  onSelect: (code: CountryCode, anchor: { x: number; y: number }) => void;
  /** One tap on a status stamp; tapping the selected one removes the mark. */
  onChoose: (code: CountryCode, status: MarkStatus) => void;
  /** A continent was opened: the map moves to it (2026-12-09). */
  onContinent?: (continent: Continent) => void;
}

/**
 * Every markable place as a list under the map (SPEC.md §5.3): filters with counts, continents
 * with progress ("Avrupa 14/44"), and search results. Everything on the map can be done from
 * here, which is also the main path for screen readers and keyboards.
 */
export function CountryList({
  marks,
  byCode,
  query,
  selected,
  onSelect,
  onChoose,
  onContinent,
  filter,
  onFilter: setFilter,
}: CountryListProps) {
  const messages = useMessages();
  const locale = useLocale();
  // Open from the start: on phones the list is a sheet under the map (Stitch, 2026-12-09).
  const [open, setOpen] = useState(true);
  const [openContinents, setOpenContinents] = useState<ReadonlySet<string>>(new Set());
  const bodyId = useId();

  const progress = useMemo(() => getContinentProgress(marks), [marks]);
  const collator = useMemo(() => new Intl.Collator(locale), [locale]);
  const matches = (country: Country) =>
    filter === 'all' || byCode.get(country.code)?.status === filter;
  const byName = (a: Country, b: Country) => collator.compare(a.name[locale], b.name[locale]);
  const searching = query.trim().length > 0;
  const results = searching ? searchMarkable(query).filter(matches) : [];
  const count = (f: ListFilter) =>
    f === 'all' ? marks.length : marks.filter((m) => m.status === f).length;

  const row = (country: Country) => {
    const status = byCode.get(country.code)?.status;
    const name = country.name[locale];
    return (
      <li
        key={country.code}
        className={styles.row}
        data-status={status}
        data-selected={country.code === selected || undefined}
      >
        <button
          type="button"
          className={styles.place}
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            onSelect(country.code, { x: rect.left + rect.width / 2, y: rect.top });
          }}
        >
          <span className={styles.flag} aria-hidden="true">
            <Flag code={country.code} />
          </span>
          <span className={styles.name}>{name}</span>
        </button>
        {/* Three small stamps: one tap marks, a second tap on the same one removes. */}
        <span className={styles.stamps}>
          {MARK_STATUSES.map((option) => (
            <button
              key={option}
              type="button"
              className={styles.stamp}
              data-status={option}
              aria-pressed={status === option}
              aria-label={format(messages.list.toggle, {
                place: name,
                status: messages.status[option],
              })}
              title={messages.status[option]}
              onClick={() => onChoose(country.code, option)}
            >
              <StatusIcon status={option} />
            </button>
          ))}
        </span>
      </li>
    );
  };

  const toggle = (continent: Continent) => {
    const next = new Set(openContinents);
    if (next.has(continent)) next.delete(continent);
    else {
      next.add(continent);
      onContinent?.(continent);
    }
    setOpenContinents(next);
  };

  /**
   * With "Tümü", continents where something is marked come first, most visited first; the rest
   * wait in one small box (2026-12-08 design). A status filter lists its continents in the usual
   * order, all open.
   */
  const markedIn = (continent: (typeof CONTINENTS)[number]) =>
    getMarkableByContinent(continent).some((c) => byCode.has(c.code));
  const visitedIn = (continent: string) =>
    progress.find((x) => x.continent === continent)?.visited ?? 0;
  const ordered =
    filter === 'all'
      ? CONTINENTS.filter(markedIn).sort((a, b) => visitedIn(b) - visitedIn(a))
      : [...CONTINENTS];
  const quiet = filter === 'all' ? CONTINENTS.filter((c) => !markedIn(c)) : [];

  const group = (continent: (typeof CONTINENTS)[number]) => {
    const countries = getMarkableByContinent(continent).filter(matches).sort(byName);
    if (!countries.length) return null;
    const p = progress.find((x) => x.continent === continent);
    // A status filter shows its countries at once; "Tümü" starts with continents closed.
    const expanded = filter !== 'all' || openContinents.has(continent);
    const panelId = `${bodyId}-${continent}`;
    return (
      <section key={continent} className={styles.group}>
        <h3 className={styles.continent}>
          <button
            type="button"
            className={styles.continentButton}
            aria-expanded={expanded}
            aria-controls={panelId}
            onClick={() => toggle(continent)}
          >
            <span className={styles.ringBox}>
              <ContinentRing share={p && p.total ? (p.visited / p.total) * 100 : 0} />
              <span className={styles.ringText} aria-hidden="true">
                {p?.visited ?? 0}
              </span>
            </span>
            <span className={styles.continentName}>{messages.continents[continent]}</span>
            <span className={styles.progress} data-started={(p?.visited ?? 0) > 0}>
              {format(messages.list.progress, {
                visited: p?.visited ?? 0,
                total: p?.total ?? 0,
              })}
            </span>
            <span className={styles.chevron} aria-hidden="true" />
          </button>
        </h3>
        {expanded && (
          <ul id={panelId} className={styles.rows}>
            {countries.map(row)}
          </ul>
        )}
      </section>
    );
  };

  return (
    <section className={styles.list} aria-labelledby={`${bodyId}-title`}>
      <h2 id={`${bodyId}-title`} className="visually-hidden">
        {messages.list.title}
      </h2>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open || searching}
        aria-controls={bodyId}
        onClick={() => setOpen(!open)}
      >
        <span className={styles.handle} aria-hidden="true" />
        <span className={styles.sheetTitle}>
          {format(messages.list.sheetTitle, {
            count: progress.filter((p) => p.visited > 0).length,
            total: CONTINENTS.length,
          })}
        </span>
        <span className={styles.chevron} data-open={open || searching} aria-hidden="true" />
      </button>

      <div id={bodyId} className={styles.body} data-open={open || searching}>
        <div className={styles.filters} role="group" aria-label={messages.list.filter}>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className={styles.filter}
              data-filter={f}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f !== 'all' && <span className={styles.dot} aria-hidden="true" />}
              {f === 'all'
                ? messages.list.all
                : f === 'wishlist'
                  ? messages.status.wishlistShort
                  : messages.status[f]}{' '}
              <span className={styles.count}>{count(f)}</span>
            </button>
          ))}
        </div>

        {searching ? (
          results.length ? (
            <ul className={styles.rows}>{results.map(row)}</ul>
          ) : (
            <p className={styles.empty}>{messages.list.noResults}</p>
          )
        ) : (
          <>
            {ordered.map((continent) => group(continent))}
            {/* Continents with nothing marked, in one small box (2026-12-08 design). */}
            {quiet.length > 0 && (
              <div className={styles.quiet}>
                <p className={styles.quietTitle}>{messages.list.unmarked}</p>
                <div className={styles.quietChips}>
                  {quiet.map((continent) => {
                    const p = progress.find((x) => x.continent === continent);
                    return (
                      <button
                        key={continent}
                        type="button"
                        className={styles.quietChip}
                        aria-expanded={openContinents.has(continent)}
                        aria-controls={`${bodyId}-${continent}`}
                        onClick={() => toggle(continent)}
                      >
                        {messages.continents[continent]}{' '}
                        <span className={styles.count}>
                          {format(messages.list.progress, {
                            visited: p?.visited ?? 0,
                            total: p?.total ?? 0,
                          })}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {quiet
                  .filter((continent) => openContinents.has(continent))
                  .map((continent) => (
                    <ul key={continent} id={`${bodyId}-${continent}`} className={styles.rows}>
                      {getMarkableByContinent(continent).filter(matches).sort(byName).map(row)}
                    </ul>
                  ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
