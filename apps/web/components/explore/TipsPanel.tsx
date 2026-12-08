'use client';

import { getCuratedTips, type CountryCode, type TipTopic } from '@postcards/core';
import { format } from '@postcards/i18n';
import { useLocale, useMessages } from '../I18nProvider';
import { checkedMonth } from './checked-month';
import styles from './CuratedPanel.module.css';

/** 24×24 line icons per tip topic. */
const ICONS: Record<TipTopic, string> = {
  visa: 'M6 3h12v18H6zM9 7h6M12 11a2 2 0 1 0 0 .01M9 16h6',
  dress: 'M8 3l-4 3 2 4 2-1v12h8V9l2 1 2-4-4-3c-1 1.5-2.3 2-4 2s-3-.5-4-2z',
  tickets: 'M4 8a2 2 0 0 0 0 4v4h16v-4a2 2 0 0 0 0-4V4H4zM10 4v12',
  money: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M6 10v.01M18 14v.01',
  transport:
    'M7 4h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM5 11h14M8 17l-2 3M16 17l2 3',
  customs: 'M4 20h16M6 20V10M18 20V10M3 10h18L12 4zM10 20v-5h4v5',
  season:
    'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  laws: 'M12 3l9 16H3zM12 10v4M12 17v.01',
};

/**
 * "Bilmen gerekenler" (Phase 2 spec §5.7a), inside the country card under "Kısaca": short,
 * practical tips written by Postcards, each with its topic, an official source where one
 * exists, and when it was last checked. The visa note is shown in "Kısaca" instead.
 */
export function TipsPanel({
  code,
  titleClass,
  checkedLine = true,
}: {
  code: CountryCode;
  titleClass?: string;
  /** False when the last check already shows beside "Kısaca" (2026-12-08 design). */
  checkedLine?: boolean;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const all = getCuratedTips(code);
  const tips = all.filter((t) => t.topic !== 'visa');
  if (all.length === 0) return null;
  const latest =
    all
      .map((t) => t.checked)
      .sort()
      .at(-1) ?? '';
  const hasVisa = all.some((t) => t.topic === 'visa');
  return (
    <div className={styles.tipsBlock}>
      {tips.length > 0 && <h2 className={titleClass}>{messages.curated.tipsTitle}</h2>}
      {tips.length > 0 && (
        <ul className={styles.tips}>
          {tips.map((tip, index) => (
            <li key={index} className={styles.tip} data-topic={tip.topic}>
              <span className={styles.tipIcon} aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  focusable="false"
                >
                  <path d={ICONS[tip.topic]} />
                </svg>
              </span>
              <div className={styles.tipBody}>
                <p className={styles.topic}>
                  {messages.curated.topics[tip.topic]}
                  {tip.passport && <span> · {messages.curated.forPassport}</span>}
                </p>
                <p className={styles.tipText}>{tip.text[locale]}</p>
                {tip.link && (
                  <a
                    className={styles.source}
                    href={tip.link}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {messages.curated.source}
                    <span aria-hidden="true"> ↗</span>
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {checkedLine && (
        <p className={styles.checked}>
          {hasVisa && `${messages.curated.checkBeforeTravel} `}
          {format(messages.curated.checked, { month: checkedMonth(latest, locale) })}
        </p>
      )}
    </div>
  );
}
