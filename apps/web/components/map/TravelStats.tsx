'use client';

import { useMemo } from 'react';
import { getTravelStats, type CountryMark } from '@postcards/core';
import { format } from '@postcards/i18n';
import { useLocale, useMessages } from '../I18nProvider';
import styles from './TravelStats.module.css';

/**
 * The travel summary above the map (SPEC.md §5.4): countries, share of the world and continents,
 * each on its own pastel tile, and the traveler title as a stamp with "Kartını paylaş". Numbers
 * "bump" when they change.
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
      ink: 'blush',
      value: number.format(stats.countriesVisited),
      label: messages.stats.countries,
    },
    {
      key: 'world',
      ink: 'sage',
      value: format(messages.stats.worldValue, { percent: number.format(percent) }),
      label: messages.stats.world,
      ring: percent,
    },
    {
      key: 'continents',
      ink: 'sky',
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
      <div className={styles.layout}>
        <dl className={styles.numbers}>
          {items.map((item) => (
            <div key={item.key} className={styles.item} data-ink={item.ink}>
              <dt className={styles.label}>{item.label}</dt>
              <dd className={styles.value}>
                <span className={styles.icon} aria-hidden="true">
                  {item.ring !== undefined ? (
                    <svg className={styles.ring} viewBox="0 0 36 36" focusable="false">
                      <circle
                        className={styles.ringTrack}
                        cx="18"
                        cy="18"
                        r="14"
                        pathLength="100"
                      />
                      {item.ring > 0 && (
                        <circle
                          className={styles.ringValue}
                          cx="18"
                          cy="18"
                          r="14"
                          pathLength="100"
                          strokeDasharray={`${Math.max(item.ring, 2)} 100`}
                        />
                      )}
                    </svg>
                  ) : (
                    <StatIcon kind={item.key} />
                  )}
                </span>
                {/* A new key restarts the bump animation whenever the value changes. */}
                <span key={item.value} className={styles.number}>
                  {item.value}
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <div className={styles.titleBox}>
          <div className={styles.titleMain}>
            <p className={styles.titleLabel}>{messages.stats.title}</p>
            <p className={styles.title}>
              <span className={styles.titleText}>{messages.titles[stats.title]}</span>
            </p>
          </div>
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
      </div>
    </section>
  );
}

/** Line icons for the tiles: a pin for countries, a globe for continents. */
function StatIcon({ kind }: { kind: string }) {
  return (
    <svg className={styles.glyph} viewBox="0 0 24 24" focusable="false">
      {kind === 'countries' ? (
        <>
          <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
          <circle cx="12" cy="10" r="2.3" />
        </>
      ) : (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.2 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.2-3.6-8.5s1.2-6.1 3.6-8.5z" />
        </>
      )}
    </svg>
  );
}
