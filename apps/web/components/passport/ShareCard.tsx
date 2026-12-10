'use client';

import { useCallback, useId, useMemo, useRef, useState } from 'react';
import { BRAND, type CountryMark } from '@postcards/core';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { shareCardModel, type CardFormat, type ShareCardModel } from '../../lib/share-card/model';
import { useLocale, useMessages } from '../I18nProvider';
import { brandFontFamily, CardDialog } from '../share/CardDialog';
import styles from './ShareCard.module.css';

export type CardRenderer = (model: ShareCardModel, fontFamily: string) => Promise<Blob>;

/** The drawing code and the map data load only when a card is made. */
const defaultRenderer: CardRenderer = async (model, fontFamily) =>
  (await import('../../lib/share-card/draw')).renderShareCard(model, fontFamily);

interface ShareCardProps {
  marks: readonly CountryMark[];
  render?: CardRenderer;
  /**
   * Only the button, for the passport cover (2026-12-10 feedback: the separate card took too
   * much room). The teaser line becomes the button's description.
   */
  compact?: boolean;
}

/**
 * "Paylaşım kartı" on the Pasaport tab (SPEC.md §5.6): a teaser card whose button opens the
 * share dialog.
 */
export function ShareCard({ marks, render, compact = false }: ShareCardProps) {
  const messages = useMessages();
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    // One compact row (2026-12-10 feedback: the card took too much room): title and line, then
    // the button at the end; on the passport cover only the button shows.
    <section className={compact ? styles.compact : styles.teaser} aria-labelledby={titleId}>
      <div className={compact ? 'visually-hidden' : styles.teaserCopy}>
        <h2 id={titleId} className={styles.teaserTitle}>
          {messages.share.title}
        </h2>
        <p id={`${titleId}-text`} className={styles.teaserText}>
          {messages.share.teaser}
        </p>
      </div>
      <button
        ref={opener}
        type="button"
        className={compact ? styles.ctaOnCover : styles.cta}
        aria-describedby={`${titleId}-text`}
        onClick={() => setOpen(true)}
      >
        <span className={styles.ctaIcon} aria-hidden="true">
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
      {open && (
        <ShareCardDialog
          marks={marks}
          source="passport"
          onClose={() => {
            setOpen(false);
            // Safari does not focus a button on click, so give focus back explicitly.
            opener.current?.focus();
          }}
          {...(render ? { render } : {})}
        />
      )}
    </section>
  );
}

interface ShareCardDialogProps {
  marks: readonly CountryMark[];
  /** Where it was opened from, for the card_downloaded event. */
  source: 'passport' | 'map' | 'celebration';
  /** Replaces "PASAPORTUM" on the card, e.g. "İlk 5 Ülke tamamlandı" after a celebration. */
  heading?: string;
  onClose: () => void;
  render?: CardRenderer;
}

/**
 * The passport share card (SPEC.md §5.6): an Instagram post or story made on the device. Opens
 * from the Pasaport tab, the map and a celebration (§5.10).
 */
export function ShareCardDialog({
  marks,
  source,
  heading,
  onClose,
  render = defaultRenderer,
}: ShareCardDialogProps) {
  const messages = useMessages();
  const locale = useLocale();
  const make = useCallback(
    (cardFormat: CardFormat) =>
      render(
        {
          ...shareCardModel(marks, messages, locale, cardFormat, BRAND.domain),
          ...(heading ? { heading } : {}),
        },
        brandFontFamily(),
      ),
    [marks, messages, locale, heading, render],
  );
  const model = useMemo(
    () => shareCardModel(marks, messages, locale, 'post', BRAND.domain),
    [marks, messages, locale],
  );
  const alt = format(messages.share.alt, {
    title: model.title,
    countries: model.numbers[0]?.value ?? '0',
    world: model.numbers[1]?.value ?? '',
    continents: model.numbers[2]?.value ?? '',
  });

  return (
    <CardDialog
      make={make}
      alt={alt}
      fileName={(cardFormat) => `${BRAND.shortName.toLowerCase()}-${cardFormat}.png`}
      privacy={messages.share.privacy}
      onSaved={(cardFormat, method) =>
        track({ name: 'card_downloaded', format: cardFormat, method, source })
      }
      onClose={onClose}
    />
  );
}
