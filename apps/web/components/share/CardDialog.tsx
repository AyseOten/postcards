'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { useMessages } from '../I18nProvider';
import { LoadingMark } from '../loading/LoadingMark';
import type { CardFormat } from '../../lib/share-card/model';
import styles from '../passport/ShareCard.module.css';

const FORMATS: readonly CardFormat[] = ['post', 'story'];
const noSubscribe = () => () => {};

/** The page's brand font (set by next/font on <html>), for drawing text on the canvas. */
export function brandFontFamily(): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue('--font-brand').trim();
  return value ? `${value}, sans-serif` : 'sans-serif';
}

interface CardDialogProps {
  /** Draws the card for a format, on the device. Must keep its identity while its data is the same. */
  make: (format: CardFormat) => Promise<Blob>;
  /** Text alternative for the finished picture. */
  alt: string;
  fileName: (format: CardFormat) => string;
  /** What the card never shows, e.g. "no notes, dates or wishlist". */
  privacy: string;
  /** For analytics: the card was saved or handed to the share sheet. */
  onSaved?: (format: CardFormat, method: 'download' | 'share') => void;
  onClose: () => void;
}

/**
 * The share dialog for an Instagram post (1080×1350) or story (1080×1920) made on the device
 * (SPEC.md §5.6 of Phase 1; Phase 2 spec §5.5). Download, share from the share sheet, or press
 * and hold the image on a phone. Used by the passport card and the list card.
 */
export function CardDialog({ make, alt, fileName, privacy, onSaved, onClose }: CardDialogProps) {
  const messages = useMessages();
  const titleId = useId();
  const [cardFormat, setCardFormat] = useState<CardFormat>('post');
  const [card, setCard] = useState<{ format: CardFormat; blob?: Blob; url?: string }>();
  const panel = useRef<HTMLDivElement>(null);

  // Make the card when the dialog opens and whenever the format or the data change.
  useEffect(() => {
    let active = true;
    make(cardFormat)
      .then((blob) => {
        if (active) setCard({ format: cardFormat, blob, url: URL.createObjectURL(blob) });
      })
      .catch(() => {
        if (active) setCard({ format: cardFormat });
      });
    return () => {
      active = false;
    };
  }, [make, cardFormat]);

  // Free the previous image.
  useEffect(() => {
    const url = card?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [card?.url]);

  // Focus inside, Tab stays inside, Escape closes, focus goes back to where it was.
  useEffect(() => {
    const element = panel.current;
    const back = document.activeElement as HTMLElement | null;
    element?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !element) return;
      const focusable = [...element.querySelectorAll<HTMLElement>('button, [href]')];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = overflow;
      back?.focus?.();
    };
  }, [onClose]);

  const canShareFiles = useSyncExternalStore(
    noSubscribe,
    () => typeof navigator.canShare === 'function',
    () => false,
  );

  const ready = card?.format === cardFormat ? card : undefined;
  const name = fileName(cardFormat);

  async function share() {
    if (!ready?.blob) return;
    const file = new File([ready.blob], name, { type: 'image/png' });
    if (!navigator.canShare?.({ files: [file] })) return;
    try {
      await navigator.share({ files: [file] });
      onSaved?.(cardFormat, 'share');
    } catch {
      // Share sheet closed.
    }
  }

  return (
    <div
      className={styles.backdrop}
      onPointerDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={panel}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {messages.share.title}
          </h2>
          <button
            type="button"
            className={styles.close}
            aria-label={messages.share.close}
            onClick={onClose}
          >
            <svg viewBox="0 0 24 24" width="1.1em" height="1.1em" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6 6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </header>

        <div className={styles.formats} role="group" aria-label={messages.share.format}>
          {FORMATS.map((f) => (
            <button
              key={f}
              type="button"
              className={styles.format}
              aria-pressed={cardFormat === f}
              onClick={() => setCardFormat(f)}
            >
              {messages.share[f]}
            </button>
          ))}
        </div>

        <div className={styles.preview} data-format={cardFormat} aria-busy={!ready}>
          {ready?.url ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local blob made on the device
            <img src={ready.url} alt={alt} className={styles.image} />
          ) : ready ? (
            <p className={styles.error} role="alert">
              {messages.share.error}
            </p>
          ) : (
            <LoadingMark kind="stamp" label={messages.share.making} visibleLabel />
          )}
        </div>

        <div className={styles.actions}>
          {ready?.url && (
            <a
              className={styles.primary}
              href={ready.url}
              download={name}
              onClick={() => onSaved?.(cardFormat, 'download')}
            >
              {messages.share.download}
            </a>
          )}
          {ready?.url && canShareFiles && (
            <button type="button" className={styles.secondary} onClick={share}>
              {messages.share.share}
            </button>
          )}
        </div>
        <p className={styles.note}>{messages.share.longPress}</p>
        <p className={styles.note}>{privacy}</p>
      </div>
    </div>
  );
}
