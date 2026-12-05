'use client';

import { useId, useMemo, useState } from 'react';
import {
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
import { useLocale, useMessages } from '../I18nProvider';
import styles from './CountryList.module.css';
import { StatusIcon } from './StatusIcon';

/** Regional-indicator flag; systems without flag emoji show the two letters instead. */
function flagEmoji(code: string): string {
  return /^[A-Z]{2}$/.test(code)
    ? String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
    : '';
}

/** A small picture for each continent heading; decorative. */
const CONTINENT_EMOJI: Record<string, string> = {
  AF: '🦒',
  AN: '🐧',
  AS: '🏯',
  EU: '🏰',
  NA: '🗽',
  OC: '🐨',
  SA: '🦜',
};

export type ListFilter = 'all' | MarkStatus;
const FILTERS: readonly ListFilter[] = ['all', 'visited', 'lived', 'wishlist'];

interface CountryListProps {
  marks: readonly CountryMark[];
  byCode: ReadonlyMap<CountryCode, CountryMark>;
  query: string;
  selected?: CountryCode;
  /** Opens the status menu next to the row. */
  onSelect: (code: CountryCode, anchor: { x: number; y: number }) => void;
  /** One tap on a status stamp; tapping the selected one removes the mark. */
  onChoose: (code: CountryCode, status: MarkStatus) => void;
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
}: CountryListProps) {
  const messages = useMessages();
  const locale = useLocale();
  const [filter, setFilter] = useState<ListFilter>('all');
  const [open, setOpen] = useState(false);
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
            {flagEmoji(country.code)}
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
        <span>{messages.list.title}</span>
        <span className={styles.toggleAction}>
          {open || searching ? messages.list.collapse : messages.list.expand}
        </span>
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
          CONTINENTS.map((continent) => {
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
                    onClick={() => {
                      const next = new Set(openContinents);
                      if (next.has(continent)) next.delete(continent);
                      else next.add(continent);
                      setOpenContinents(next);
                    }}
                  >
                    <span className={styles.emoji} aria-hidden="true">
                      {CONTINENT_EMOJI[continent]}
                    </span>
                    <span className={styles.continentText}>
                      <span className={styles.continentLine}>
                        <span className={styles.continentName}>
                          {messages.continents[continent]}
                        </span>
                        <span className={styles.progress} data-started={(p?.visited ?? 0) > 0}>
                          {format(messages.list.progress, {
                            visited: p?.visited ?? 0,
                            total: p?.total ?? 0,
                          })}
                        </span>
                      </span>
                      <span
                        className={styles.bar}
                        aria-hidden="true"
                        style={{
                          ['--progress' as string]: `${p && p.total ? (p.visited / p.total) * 100 : 0}%`,
                        }}
                      />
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
          })
        )}
      </div>
    </section>
  );
}
