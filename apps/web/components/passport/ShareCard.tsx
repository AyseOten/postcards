'use client';

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { BRAND, type CountryMark } from '@postcards/core';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { shareCardModel, type CardFormat, type ShareCardModel } from '../../lib/share-card/model';
import { useLocale, useMessages } from '../I18nProvider';
import { LoadingMark } from '../loading/LoadingMark';
import styles from './ShareCard.module.css';

export type CardRenderer = (model: ShareCardModel, fontFamily: string) => Promise<Blob>;

/** The drawing code and the map data load only when a card is made. */
const defaultRenderer: CardRenderer = async (model, fontFamily) =>
  (await import('../../lib/share-card/draw')).renderShareCard(model, fontFamily);

const FORMATS: readonly CardFormat[] = ['post', 'story'];
const noSubscribe = () => () => {};

/** The page's brand font (set by next/font on <html>), for drawing text on the canvas. */
function brandFontFamily(): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue('--font-brand').trim();
  return value ? `${value}, sans-serif` : 'sans-serif';
}

interface ShareCardProps {
  marks: readonly CountryMark[];
  render?: CardRenderer;
}

/**
 * "Paylaşım kartı" on the Pasaport tab (SPEC.md §5.6): a teaser card whose button opens the
 * share dialog.
 */
export function ShareCard({ marks, render }: ShareCardProps) {
  const messages = useMessages();
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <section className={styles.teaser} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.teaserTitle}>
        {messages.share.title}
      </h2>
      <p className={styles.teaserText}>{messages.share.teaser}</p>
      <button ref={opener} type="button" className={styles.cta} onClick={() => setOpen(true)}>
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
 * The share dialog (SPEC.md §5.6): an Instagram post (1080×1350) or story (1080×1920) made on
 * the device. Download, share to Instagram from the share sheet, or press and hold the image on
 * a phone. Opens from the Pasaport tab and from a celebration (§5.10).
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
  const titleId = useId();
  const [cardFormat, setCardFormat] = useState<CardFormat>('post');
  const [card, setCard] = useState<{ format: CardFormat; blob?: Blob; url?: string }>();
  const panel = useRef<HTMLDivElement>(null);

  const model = useMemo(
    () => ({
      ...shareCardModel(marks, messages, locale, cardFormat, BRAND.domain),
      ...(heading ? { heading } : {}),
    }),
    [marks, messages, locale, cardFormat, heading],
  );

  // Make the card when the dialog opens and whenever the format or marks change.
  useEffect(() => {
    let active = true;
    render(model, brandFontFamily())
      .then((blob) => {
        if (active) setCard({ format: model.format, blob, url: URL.createObjectURL(blob) });
      })
      .catch(() => {
        if (active) setCard({ format: model.format });
      });
    return () => {
      active = false;
    };
  }, [model, render]);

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
  const fileName = `${BRAND.shortName.toLowerCase()}-${cardFormat}.png`;
  const alt = format(messages.share.alt, {
    title: model.title,
    countries: model.numbers[0]?.value ?? '0',
    world: model.numbers[1]?.value ?? '',
    continents: model.numbers[2]?.value ?? '',
  });

  async function share() {
    if (!ready?.blob) return;
    const file = new File([ready.blob], fileName, { type: 'image/png' });
    if (!navigator.canShare?.({ files: [file] })) return;
    try {
      await navigator.share({ files: [file] });
      track({ name: 'card_downloaded', format: cardFormat, method: 'share', source });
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
              download={fileName}
              onClick={() =>
                track({
                  name: 'card_downloaded',
                  format: cardFormat,
                  method: 'download',
                  source,
                })
              }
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
        <p className={styles.note}>{messages.share.privacy}</p>
      </div>
    </div>
  );
}
