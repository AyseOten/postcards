'use client';

import { useId } from 'react';
import { getCuratedTips, type CountryCode, type TipTopic } from '@postcards/core';
import { format } from '@postcards/i18n';
import { useLocale, useMessages } from '../I18nProvider';
import { checkedMonth } from './CuratedPanel';
import lists from './ListsPanel.module.css';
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
};

/**
 * "Bilmen gerekenler" (Phase 2 spec §5.7a): short, practical tips written by Postcards, each
 * with its topic, an official source where one exists, and when it was last checked. Visa notes
 * say which passport they are for.
 */
export function TipsPanel({ code }: { code: CountryCode }) {
  const messages = useMessages();
  const locale = useLocale();
  const titleId = useId();
  const tips = getCuratedTips(code);
  if (tips.length === 0) return null;
  const latest =
    tips
      .map((t) => t.checked)
      .sort()
      .at(-1) ?? '';
  const hasVisa = tips.some((t) => t.topic === 'visa');
  return (
    <section className={lists.card} aria-labelledby={titleId}>
      <h2 id={titleId} className={lists.title}>
        {messages.curated.tipsTitle}
      </h2>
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
      <p className={styles.checked}>
        {hasVisa && `${messages.curated.checkBeforeTravel} `}
        {format(messages.curated.checked, { month: checkedMonth(latest, locale) })}
      </p>
    </section>
  );
}
