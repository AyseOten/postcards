'use client';

import { useMemo, type ReactNode } from 'react';
import { getTravelStats, type CountryMark } from '@postcards/core';
import { format } from '@postcards/i18n';
import { useLocale, useMessages } from '../I18nProvider';
import styles from './TravelStats.module.css';

/**
 * The travel summary above the map (SPEC.md §5.4): countries (with the split by status), share
 * of the world (with a bar) and continents (one dot each) as three small cards, and
 * "Kartını paylaş". The traveler title lives in the Passport and the
 * celebrations (2026-12-07: it repeated here and took room). Numbers "bump" when they change.
 */
export function TravelStats({
  marks,
  loaded = true,
  onShare,
  heading = true,
}: {
  marks: readonly CountryMark[];
  /** False until the stored marks are read: the numbers wait instead of flashing "0". */
  loaded?: boolean;
  /** Opens the share card (SPEC.md §5.6); shown once there is a country to share. */
  onShare?: () => void;
  /** "Seyahat özetin" over the cards; off where the page has its own heading. */
  heading?: boolean;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const stats = useMemo(() => getTravelStats(marks), [marks]);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const percent = Math.min(100, stats.worldPercent);

  const visited = marks.filter((m) => m.status === 'visited').length;
  const lived = marks.filter((m) => m.status === 'lived').length;
  const continents = stats.continentsVisited.length;

  return (
    <section
      className={styles.stats}
      aria-label={messages.stats.label}
      aria-busy={!loaded || undefined}
      data-pending={!loaded || undefined}
    >
      {(heading || onShare) && (
        <div className={styles.head}>
          {heading && <h2 className={styles.headTitle}>{messages.stats.label}</h2>}
          {onShare && loaded && stats.countriesVisited > 0 && (
            <button type="button" className={styles.share} onClick={onShare}>
              <span className={styles.shareIcon} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="0.95rem" height="0.95rem" focusable="false">
                  <path
                    d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className={styles.shareText}>{messages.share.open}</span>
            </button>
          )}
        </div>
      )}
      <div className={styles.layout}>
        <dl className={styles.numbers}>
          <Stat
            kind="countries"
            label={messages.stats.countries}
            value={number.format(stats.countriesVisited)}
            detail={
              <span className={styles.sub}>
                {messages.status.visited} {number.format(visited)} · {messages.status.lived}{' '}
                {number.format(lived)}
              </span>
            }
          />
          <Stat
            kind="world"
            label={messages.stats.world}
            value={format(messages.stats.worldValue, { percent: number.format(percent) })}
            detail={
              <span className={styles.bar} aria-hidden="true">
                <span style={{ inlineSize: `${percent > 0 ? Math.max(percent, 2) : 0}%` }} />
              </span>
            }
          />
          <Stat
            kind="continents"
            label={messages.stats.continents}
            value={format(messages.stats.continentsValue, {
              count: continents,
              total: stats.continentTotal,
            })}
            detail={
              <span className={styles.dots} aria-hidden="true">
                {Array.from({ length: stats.continentTotal }, (_, i) => (
                  <span key={i} data-on={i < continents || undefined} />
                ))}
              </span>
            }
          />
        </dl>
      </div>
    </section>
  );
}

const INKS = { countries: 'blush', world: 'sage', continents: 'sky' } as const;
type StatKind = keyof typeof INKS;

/**
 * One card: the label and a small icon on top, the number, then a detail (the split by status,
 * a progress bar, one dot per continent).
 */
function Stat({
  kind,
  label,
  value,
  detail,
}: {
  kind: StatKind;
  label: string;
  value: string;
  detail: ReactNode;
}) {
  return (
    <div className={styles.item} data-ink={INKS[kind]}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>
        <span className={styles.icon} aria-hidden="true">
          <StatIcon kind={kind} />
        </span>
        {/* A new key restarts the bump animation whenever the value changes. */}
        <span key={value} className={styles.number}>
          {value}
        </span>
        {detail}
      </dd>
    </div>
  );
}

/** Line icons: a pin for countries, a globe for the world, stacked layers for continents. */
function StatIcon({ kind }: { kind: StatKind }) {
  return (
    <svg className={styles.glyph} viewBox="0 0 24 24" focusable="false">
      {kind === 'countries' && (
        <>
          <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
          <circle cx="12" cy="10" r="2.3" />
        </>
      )}
      {kind === 'world' && (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.2 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.2-3.6-8.5s1.2-6.1 3.6-8.5z" />
        </>
      )}
      {kind === 'continents' && (
        <>
          <path d="M12 4 3.5 8.5 12 13l8.5-4.5z" />
          <path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" />
        </>
      )}
    </svg>
  );
}
