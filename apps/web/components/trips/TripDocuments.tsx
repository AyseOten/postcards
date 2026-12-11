'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { DOCUMENTS_MAX_BYTES, DOCUMENTS_PER_TRIP, type TripDocument } from '@postcards/core';
import type { DocumentsRepository } from '@postcards/data';
import { format } from '@postcards/i18n';
import { track } from '../../lib/analytics';
import { useLocale, useMessages } from '../I18nProvider';
import { RowMenu } from './RowMenu';
import { CardTitle } from './CardTitle';
import styles from './TripDocuments.module.css';

/** Images the browser can show; HEIC is kept but only downloaded. */
const PREVIEWABLE = new Set(['image/jpeg', 'image/png']);
const ACCEPT =
  '.pdf,.jpg,.jpeg,.png,.heic,.heif,application/pdf,image/jpeg,image/png,image/heic,image/heif';

/**
 * "Belgeler" (Phase 3.5 spec §5.4, Stitch 2026-12-09): tickets, vouchers and QR screenshots kept
 * on this device only. Nothing here is uploaded, synced or shared.
 */
export function TripDocuments({
  tripId,
  repository,
  hideWhenEmpty = false,
  onRemoved,
}: {
  tripId: string;
  repository: DocumentsRepository;
  /** Past trips show the card only when it has something. */
  hideWhenEmpty?: boolean;
  onRemoved: (text: string, undo: () => Promise<void>) => void;
}) {
  const messages = useMessages();
  const locale = useLocale();
  const t = messages.documents;
  const input = useRef<HTMLInputElement>(null);
  const [documents, setDocuments] = useState<TripDocument[]>([]);
  const [used, setUsed] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<TripDocument>();
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.all([repository.list(tripId), repository.usage()]).then(([list, bytes]) => {
      if (!active) return;
      setDocuments(list);
      setUsed(bytes);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [repository, tripId, version]);

  // Small pictures for JPG and PNG, freed when the list changes or the card goes away.
  const imageIds = useMemo(
    () => documents.filter((d) => PREVIEWABLE.has(d.type)).map((d) => d.id),
    [documents],
  );
  useEffect(() => {
    let active = true;
    const urls: string[] = [];
    void Promise.all(
      imageIds.map(async (id) => {
        const blob = await repository.file(id);
        if (!blob || typeof URL.createObjectURL !== 'function') return undefined;
        const url = URL.createObjectURL(blob);
        urls.push(url);
        return [id, url] as const;
      }),
    ).then((pairs) => {
      if (active) setThumbs(Object.fromEntries(pairs.filter((p) => p !== undefined)));
    });
    return () => {
      active = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [repository, imageIds]);

  const size = (bytes: number) =>
    bytes < 1024 * 1024
      ? format(t.kb, { count: Math.max(1, Math.round(bytes / 1024)).toLocaleString(locale) })
      : format(t.mb, {
          count: (bytes / (1024 * 1024)).toLocaleString(locale, { maximumFractionDigits: 1 }),
        });

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(undefined);
    let added = 0;
    try {
      for (const file of Array.from(files)) {
        const result = await repository.add(tripId, {
          name: file.name,
          type: file.type,
          size: file.size,
          blob: file,
        });
        if (result.ok) added++;
        else {
          setError(format(t.refused[result.reason], { name: file.name }));
          break;
        }
      }
    } catch {
      // The browser refused to store it (storage full, blocked site data…): never leave the
      // button stuck.
      setError(t.saveFailed);
    }
    if (added > 0) {
      track({ name: 'document_added' });
      // Ask once to keep the data when the browser could otherwise clear it.
      void navigator.storage?.persist?.().catch(() => undefined);
    }
    setBusy(false);
    setVersion((v) => v + 1);
    if (input.current) input.current.value = '';
  }

  async function show(document: TripDocument) {
    if (document.type === 'application/pdf') {
      // The browser's own PDF viewer, in a new tab.
      const blob = await repository.file(document.id);
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return;
    }
    setOpen(document);
  }

  async function download(document: TripDocument) {
    const blob = await repository.file(document.id);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement('a');
    link.href = url;
    link.download = document.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  async function remove(document: TripDocument) {
    const removed = await repository.remove(document.id);
    setOpen(undefined);
    setVersion((v) => v + 1);
    if (!removed) return;
    onRemoved(format(t.removed, { name: document.name }), async () => {
      await repository.restore(removed.document, removed.file);
      setVersion((v) => v + 1);
    });
  }

  if (!loaded || (hideWhenEmpty && documents.length === 0)) return null;

  return (
    <section className={styles.card} aria-labelledby="trip-documents">
      <div className={styles.head}>
        <CardTitle icon="documents" sub={t.subtitle}>
          <h2 id="trip-documents" className={styles.title}>
            {t.title}
          </h2>
        </CardTitle>
        {repository.available && documents.length < DOCUMENTS_PER_TRIP && (
          <>
            <input
              ref={input}
              id="trip-documents-input"
              className="visually-hidden"
              type="file"
              accept={ACCEPT}
              multiple
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => void add(event.target.files)}
            />
            <button
              type="button"
              className={styles.add}
              disabled={busy}
              aria-busy={busy || undefined}
              onClick={() => input.current?.click()}
            >
              {t.add}
            </button>
          </>
        )}
      </div>

      {!repository.available ? (
        <p className={styles.empty}>{t.unavailable}</p>
      ) : documents.length === 0 ? (
        <p className={styles.empty}>{t.empty}</p>
      ) : (
        <ul className={styles.grid}>
          {documents.map((d, i) => (
            <li key={d.id}>
              <button
                type="button"
                className={styles.tile}
                onClick={() => void show(d)}
                aria-label={format(t.openLabel, { name: d.name })}
              >
                {thumbs[d.id] ? (
                  <img src={thumbs[d.id]} alt="" className={styles.thumb} />
                ) : (
                  <span
                    className={styles.icon}
                    data-kind={d.type === 'application/pdf' ? 'pdf' : 'image'}
                    data-tint={i % 2 ? 'teal' : 'coral'}
                    aria-hidden="true"
                  >
                    <FileIcon pdf={d.type === 'application/pdf'} />
                  </span>
                )}
                <span className={styles.tileText}>
                  <span className={styles.name}>{d.name}</span>
                  {/* "PDF · 240 KB", as in the 2026-12-10 design. */}
                  <span className={styles.size}>
                    {`${d.type === 'application/pdf' ? 'PDF' : d.type.replace('image/', '').toUpperCase()} · ${size(d.size)}`}
                  </span>
                </span>
              </button>
              {/* ⋯ on every row (2026-12-10 design; removing was hidden in the viewer): download,
                  to keep a copy elsewhere since documents stay here, and remove. */}
              <span className={styles.tileMenu}>
                <RowMenu
                  label={format(messages.trips.actions, { item: d.name })}
                  items={[
                    { label: t.download, onSelect: () => void download(d) },
                    { label: t.remove, danger: true, onSelect: () => void remove(d) },
                  ]}
                />
              </span>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <p className={styles.note}>
        {t.privateNote}
        {/* The space used, once it starts to matter (half the device's share). */}
        {used >= DOCUMENTS_MAX_BYTES / 2 &&
          ` · ${format(t.usage, { used: size(used), max: size(DOCUMENTS_MAX_BYTES) })}`}
      </p>

      {open && (
        <DocumentViewer
          document={open}
          url={thumbs[open.id]}
          onClose={() => setOpen(undefined)}
          onDownload={() => void download(open)}
          onRemove={() => void remove(open)}
        />
      )}
    </section>
  );
}

function DocumentViewer({
  document,
  url,
  onClose,
  onDownload,
  onRemove,
}: {
  document: TripDocument;
  url: string | undefined;
  onClose: () => void;
  onDownload: () => void;
  onRemove: () => void;
}) {
  const messages = useMessages();
  const t = messages.documents;
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element || element.open) return;
    if (typeof element.showModal === 'function') element.showModal();
    else element.setAttribute('open', '');
  }, []);

  return (
    <dialog
      ref={dialog}
      className={styles.viewer}
      aria-label={document.name}
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      <div className={styles.viewerBar}>
        <span className={styles.viewerName}>{document.name}</span>
        <button type="button" className={styles.ghost} onClick={onDownload}>
          {t.download}
        </button>
        <button type="button" className={styles.danger} onClick={onRemove}>
          {t.remove}
        </button>
        <button type="button" className={styles.close} aria-label={t.close} onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      {url ? (
        <img src={url} alt={document.name} className={styles.full} />
      ) : (
        <p className={styles.noPreview}>{t.noPreview}</p>
      )}
    </dialog>
  );
}

function FileIcon({ pdf }: { pdf: boolean }) {
  return (
    <svg viewBox="0 0 24 24" focusable="false">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      {pdf ? <path d="M8.5 15.5h7M8.5 12.5h7" /> : <path d="m8 17 2.5-3 2 2 1.5-2 2 3z" />}
    </svg>
  );
}
