'use client';

import { useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  averageScore,
  communityScoreFor,
  RATING_CATEGORIES,
  type CommunityScore,
  RATING_SCORES,
  type CountryRating,
  type RatingCategory,
  type RatingScore,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import type { StampInkKey } from '@postcards/tokens';
import { useLocale, useMessages } from '../I18nProvider';
import { RatingIcon } from './RatingIcon';
import styles from './RatingsPanel.module.css';

/** A pastel ink per category, so the card is not one heavy color (2026-12-07). */
const INK: Record<RatingCategory, StampInkKey> = {
  shopping: 'blush',
  nature: 'sage',
  food: 'honey',
  culture: 'lilac',
  budget: 'sky',
  transport: 'sky',
  kids: 'honey',
  cleanliness: 'sage',
  safety: 'lilac',
};

/** Categories open on phones; the rest sit behind "5 başlık daha" (§5.2). */
const FIRST_SHOWN = 4;

interface RatingsPanelProps {
  rating: CountryRating | undefined;
  /** False for wishlist and unmarked countries: the categories are shown, but greyed out. */
  canRate: boolean;
  onTap: (category: RatingCategory, score: RatingScore) => Promise<boolean>;
  /**
   * Everyone's averages (Phase 2 spec §6): a line under each category that has enough raters.
   * Undefined while loading or offline: no community line at all.
   */
  community?: readonly CommunityScore[];
}

/**
 * "Senin puanların" (Phase 2 spec §5.2): nine categories, each scored with five small stamps.
 * One tap sets a score; tapping the current score clears it. Each category is a radio group
 * for screen readers and keyboards (arrow keys move and choose, like any radio group).
 */
export function RatingsPanel({ rating, canRate, onTap, community }: RatingsPanelProps) {
  const messages = useMessages();
  const titleId = useId();
  const [expanded, setExpanded] = useState(false);
  const [saved, setSaved] = useState(0);
  const locale = useLocale();
  const scores = rating?.scores ?? {};
  const average = averageScore(rating);
  // A hidden category that has a score is never hidden.
  const hiddenScored = RATING_CATEGORIES.slice(FIRST_SHOWN).some((c) => scores[c]);
  const open = expanded || hiddenScored;
  const shown = open ? RATING_CATEGORIES : RATING_CATEGORIES.slice(0, FIRST_SHOWN);

  async function tap(category: RatingCategory, score: RatingScore) {
    if (await onTap(category, score)) setSaved((n) => n + 1);
  }

  return (
    <section className={styles.card} aria-labelledby={titleId} data-locked={!canRate || undefined}>
      <div className={styles.top}>
        <h2 id={titleId} className={styles.title}>
          {messages.ratings.title}
        </h2>
        {average !== undefined && (
          <span className={styles.average}>
            {format(messages.ratings.average, {
              value: average.toLocaleString(locale, { maximumFractionDigits: 1 }),
            })}
          </span>
        )}
        <p className={styles.saved} role="status" key={saved} data-visible={saved > 0 || undefined}>
          {saved > 0 ? messages.ratings.saved : ''}
        </p>
      </div>
      {canRate ? (
        <p className="visually-hidden">{messages.ratings.hint}</p>
      ) : (
        <p className={styles.locked}>
          <strong>{messages.ratings.locked}</strong>
          <span>{messages.ratings.lockedHint}</span>
        </p>
      )}

      {community?.length === 0 && (
        <p className={styles.communityNone}>{messages.ratings.communityNone}</p>
      )}

      <ul className={styles.rows}>
        {shown.map((category) => (
          <li key={category}>
            <CategoryRow
              category={category}
              score={scores[category]}
              community={community && communityScoreFor(community, category)}
              disabled={!canRate}
              onTap={(score) => void tap(category, score)}
            />
          </li>
        ))}
      </ul>

      {!hiddenScored && (
        <button
          type="button"
          className={styles.more}
          aria-expanded={open}
          onClick={() => setExpanded((value) => !value)}
        >
          {open
            ? messages.ratings.less
            : format(messages.ratings.more, { count: RATING_CATEGORIES.length - FIRST_SHOWN })}
        </button>
      )}
    </section>
  );
}

function CategoryRow({
  category,
  score,
  community,
  disabled,
  onTap,
}: {
  category: RatingCategory;
  score: RatingScore | undefined;
  community: CommunityScore | undefined;
  disabled: boolean;
  onTap: (score: RatingScore) => void;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const name = messages.ratings.categories[category];
  // Roving focus: the chosen score is the tab stop, or the first one when nothing is chosen.
  const tabStop = score ?? 1;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowUp'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowDown'
          ? -1
          : 0;
    if (!step || disabled) return;
    event.preventDefault();
    // Logical order follows the page direction; RTL flips left and right.
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const horizontal = event.key === 'ArrowRight' || event.key === 'ArrowLeft';
    const delta = rtl && horizontal ? -step : step;
    const next = Math.min(5, Math.max(1, (score ?? 0) + delta)) as RatingScore;
    if (next !== score) onTap(next);
    buttons.current[next - 1]?.focus();
  }

  return (
    <div className={styles.row} data-ink={INK[category]}>
      <span className={styles.labelColumn}>
        <span className={styles.label} aria-hidden="true">
          <span className={styles.icon}>
            <RatingIcon category={category} />
          </span>
          {name}
        </span>
        {community && (
          <span className={styles.community}>
            {format(messages.ratings.community, {
              value: community.average.toLocaleString(locale, {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              }),
              count: community.raters.toLocaleString(locale),
            })}
          </span>
        )}
      </span>
      <div
        className={styles.scores}
        role="radiogroup"
        aria-label={
          score
            ? format(messages.ratings.group, { category: name, score })
            : format(messages.ratings.groupEmpty, { category: name })
        }
        aria-disabled={disabled || undefined}
        onKeyDown={onKeyDown}
      >
        {RATING_SCORES.map((value) => (
          <button
            key={value}
            ref={(element) => {
              buttons.current[value - 1] = element;
            }}
            type="button"
            role="radio"
            className={styles.stamp}
            aria-checked={score === value}
            aria-label={format(messages.ratings.score, { score: value })}
            data-filled={score !== undefined && value <= score ? true : undefined}
            tabIndex={value === tabStop ? 0 : -1}
            disabled={disabled}
            onClick={() => onTap(value)}
          >
            <span aria-hidden="true">{value}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
