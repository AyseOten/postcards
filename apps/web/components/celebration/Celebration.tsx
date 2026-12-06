'use client';

import { useEffect, useId, useRef, type CSSProperties } from 'react';
import type { Celebration as Moment, CollectionId } from '@postcards/core';
import { format, type Messages } from '@postcards/i18n';
import { useMessages } from '../I18nProvider';
import styles from './Celebration.module.css';

/** Confetti pieces; a fixed pattern (no randomness) so renders are stable. */
const CONFETTI = 36;

/** A small, repeatable pseudo-random number in [0, 1) for piece `i` and channel `k`. */
function noise(i: number, k: number) {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function collectionName(messages: Messages, id: CollectionId) {
  return id in messages.regions
    ? messages.regions[id as keyof Messages['regions']]
    : messages.collections[id as keyof Messages['collections']];
}

/** Kicker, headline and a short chip name for one moment. */
function describe(messages: Messages, moment: Moment) {
  switch (moment.kind) {
    case 'collection': {
      const name = collectionName(messages, moment.id);
      return { kicker: messages.celebrate.collection, headline: name, chip: name };
    }
    case 'title': {
      const name = messages.titles[moment.title];
      return {
        kicker: messages.celebrate.title,
        headline: format(messages.celebrate.titleName, { title: name }),
        chip: name,
      };
    }
    case 'continent': {
      const name = messages.continents[moment.continent];
      return {
        kicker: format(messages.celebrate.continent, { count: moment.count }),
        headline: name,
        chip: name,
      };
    }
  }
}

/** The emblem in the middle of the postmark. Decorative. */
function Emblem({ moment }: { moment: Moment }) {
  if (moment.kind === 'continent') {
    return <span className={styles.count}>{moment.count}</span>;
  }
  return (
    <svg viewBox="0 0 24 24" width="2.4rem" height="2.4rem" aria-hidden="true" focusable="false">
      {moment.kind === 'collection' ? (
        <path
          d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"
          fill="currentColor"
        />
      ) : (
        <path
          d="M5 15l7-6 7 6M5 20l7-6 7 6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

interface CelebrationProps {
  /** Most important first; the first one is the headline, the rest are listed as chips. */
  moments: readonly Moment[];
  onClose: () => void;
  /**
   * Opens the share card (SPEC.md §5.6) with a heading for this moment, e.g. "İlk 5 Ülke
   * tamamlandı". Without it, there is no share button.
   */
  onShare?: (heading: string) => void;
}

/** The share card's heading for a moment. */
function shareHeading(messages: Messages, moment: Moment): string {
  switch (moment.kind) {
    case 'collection':
      return format(messages.celebrate.collectionDone, {
        name: collectionName(messages, moment.id),
      });
    case 'title':
      return messages.celebrate.title;
    case 'continent':
      return format(messages.celebrate.continent, { count: moment.count });
  }
}

/**
 * Full-screen celebration (SPEC.md §5.10) for a completed collection, a title up or a new
 * continent: a postmark lands, confetti falls, then a "Devam" button. A tap anywhere or Escape
 * closes it and focus goes back. With reduced motion it only fades in, with no confetti.
 */
export function Celebration({ moments, onClose, onShare }: CelebrationProps) {
  const messages = useMessages();
  const titleId = useId();
  const kickerId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [main, ...rest] = moments;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    button.current?.focus();
    // On window, in the capture phase: before any dialog underneath handles the same key.
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      } else if (event.key === 'Tab') {
        // Focus moves only between the card's buttons.
        event.preventDefault();
        event.stopPropagation();
        const buttons = [...(card.current?.querySelectorAll('button') ?? [])];
        const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next = (at + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
        buttons[next]?.focus();
      }
    }
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      previous?.focus?.();
    };
  }, [onClose]);

  if (!main) return null;
  const text = describe(messages, main);

  return (
    <div className={styles.backdrop} onPointerDown={onClose}>
      <div className={styles.confetti} aria-hidden="true">
        {Array.from({ length: CONFETTI }, (_, i) => (
          <span
            key={i}
            className={styles.piece}
            data-tone={i % 4}
            data-round={noise(i, 5) > 0.7 || undefined}
            style={
              {
                '--x': `${(noise(i, 1) * 100).toFixed(1)}%`,
                '--delay': `${Math.round(noise(i, 2) * 320)}ms`,
                '--spin': `${Math.round(noise(i, 3) * 720 - 360)}deg`,
                '--drift': `${Math.round(noise(i, 4) * 120 - 60)}px`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div
        className={styles.card}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={kickerId}
        ref={card}
        data-kind={main.kind}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <span className={styles.burst} aria-hidden="true" />
        <span className={styles.mark} aria-hidden="true">
          <Emblem moment={main} />
        </span>
        <p id={kickerId} className={styles.kicker}>
          {text.kicker}
        </p>
        <h2 id={titleId} className={styles.headline}>
          {text.headline}
        </h2>
        {rest.length > 0 && (
          <p className={styles.also}>
            <span className={styles.alsoLabel}>{messages.celebrate.also}</span>
            {rest.map((moment) => (
              <span key={moment.key} className={styles.chip} data-kind={moment.kind}>
                {describe(messages, moment).chip}
              </span>
            ))}
          </p>
        )}
        <div className={styles.actions}>
          {onShare && (
            <button
              ref={button}
              type="button"
              className={styles.continue}
              onClick={() => onShare(shareHeading(messages, main))}
            >
              {messages.celebrate.share}
            </button>
          )}
          <button
            ref={onShare ? undefined : button}
            type="button"
            className={onShare ? styles.secondary : styles.continue}
            onClick={onClose}
          >
            {messages.celebrate.continue}
          </button>
        </div>
      </div>
    </div>
  );
}
