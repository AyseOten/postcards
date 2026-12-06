'use client';

import { useMemo } from 'react';
import { getTravelStats, type CountryMark } from '@postcards/core';
import { format } from '@postcards/i18n';
import { useLocale, useMessages } from '../I18nProvider';
import styles from './TravelStats.module.css';

/**
 * The travel summary above the map (SPEC.md §5.4): big numbers for countries, share of the
 * world and continents, and the traveler title as a stamp. Numbers "bump" when they change.
 */
export function TravelStats({
  marks,
  loaded = true,
  onShare,
}: {
  marks: readonly CountryMark[];
  /** False until the stored marks are read: the numbers wait instead of flashing "0". */
  loaded?: boolean;
  /** Opens the share card (SPEC.md §5.6); shown once there is a country to share. */
  onShare?: () => void;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const stats = useMemo(() => getTravelStats(marks), [marks]);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const percent = Math.min(100, stats.worldPercent);

  const items = [
    {
      key: 'countries',
      value: number.format(stats.countriesVisited),
      label: messages.stats.countries,
    },
    {
      key: 'world',
      value: format(messages.stats.worldValue, { percent: number.format(percent) }),
      label: messages.stats.world,
      ring: percent,
    },
    {
      key: 'continents',
      value: format(messages.stats.continentsValue, {
        count: stats.continentsVisited.length,
        total: stats.continentTotal,
      }),
      label: messages.stats.continents,
    },
  ];

  return (
    <section
      className={styles.stats}
      aria-label={messages.stats.label}
      aria-busy={!loaded || undefined}
      data-pending={!loaded || undefined}
    >
      <dl className={styles.numbers}>
        {items.map((item) => (
          <div key={item.key} className={styles.item}>
            <dt className={styles.label}>{item.label}</dt>
            <dd className={styles.value}>
              {item.ring !== undefined && (
                <svg
                  className={styles.ring}
                  viewBox="0 0 36 36"
                  aria-hidden="true"
                  focusable="false"
                >
                  <circle className={styles.ringTrack} cx="18" cy="18" r="15" pathLength="100" />
                  {item.ring > 0 && (
                    <circle
                      className={styles.ringValue}
                      cx="18"
                      cy="18"
                      r="15"
                      pathLength="100"
                      strokeDasharray={`${Math.max(item.ring, 2)} 100`}
                    />
                  )}
                </svg>
              )}
              {/* A new key restarts the bump animation whenever the value changes. */}
              <span key={item.value} className={styles.number}>
                {item.value}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <div className={styles.titleBox}>
        <p className={styles.titleLabel}>{messages.stats.title}</p>
        <p className={styles.title}>
          <span className={styles.titleText}>{messages.titles[stats.title]}</span>
        </p>
        {onShare && loaded && stats.countriesVisited > 0 && (
          <button type="button" className={styles.share} onClick={onShare}>
            <span className={styles.shareIcon} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="0.85rem" height="0.85rem" focusable="false">
                <path
                  d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            {messages.share.open}
          </button>
        )}
      </div>
    </section>
  );
}
