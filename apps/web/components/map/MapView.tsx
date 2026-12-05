'use client';

import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import type { CountryCode, CountryMark, MarkStatus } from '@postcards/core';
import type { MarksRepository } from '@postcards/data';
import { format } from '@postcards/i18n';
import { marksRepository } from '../../lib/repositories';
import { CountryList } from './CountryList';
import { MapLegend } from './MapLegend';
import styles from './MapView.module.css';
import type { PlaceInfo } from './places';
import { StatusPanel } from './StatusPanel';
import { UndoToast } from './UndoToast';
import { statusStyles } from './statusStyles';
import { useMarks } from './useMarks';
import { useMessages } from '../I18nProvider';

interface MapViewProps {
  /** The server-rendered WorldMap SVG. */
  children: ReactNode;
  places: Record<CountryCode, PlaceInfo>;
  repository?: MarksRepository;
}

/**
 * Makes the static map interactive (ADR 0009): one click handler for the whole SVG
 * (event delegation on data-code), status colors as a small style block, the status panel
 * for markable places and a short note for territories.
 */
export function MapView({ children, places, repository = marksRepository }: MapViewProps) {
  const messages = useMessages();
  const { marks, byCode, saveFailed, setStatus, remove, restore } = useMarks(repository);
  const [selected, setSelected] = useState<CountryCode>();
  const [note, setNote] = useState<string>();
  const [undo, setUndo] = useState<{ text: string; code: CountryCode; previous?: CountryMark }>();
  const dismissUndo = useCallback(() => setUndo(undefined), []);
  const [query, setQuery] = useState('');
  const search = useRef<HTMLInputElement>(null);

  // Web keyboard: "/" focuses the search, Escape closes the card (SPEC.md §5.3).
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const typing =
        event.target instanceof HTMLElement &&
        event.target.closest('input, textarea, select, [contenteditable]');
      if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        search.current?.focus();
      } else if (event.key === 'Escape' && !typing) {
        setSelected(undefined);
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  /** One tap: set the status, or remove it if it is already set; then close and offer undo. */
  function choose(code: CountryCode, status: MarkStatus) {
    const previous = byCode.get(code);
    const name = places[code]?.name ?? code;
    if (previous?.status === status) {
      void remove(code);
      setUndo({ text: format(messages.map.removed, { place: name }), code, previous });
    } else {
      void setStatus(code, status);
      setUndo({
        text: format(messages.map.marked, { place: name, status: messages.status[status] }),
        code,
        previous,
      });
    }
    setSelected(undefined);
  }

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const target = (event.target as Element).closest<SVGElement>('[data-code]');
    const code = target?.dataset.code;
    const place = code ? places[code] : undefined;
    if (!code || !place) return;

    if (place.kind === 'markable') {
      setNote(undefined);
      setSelected(code);
    } else {
      setSelected(undefined);
      setNote(
        place.kind === 'territory'
          ? format(messages.map.territory, { place: place.name, owner: place.owner ?? '' })
          : format(messages.map.disputed, { place: place.name }),
      );
    }
  }

  const selectedPlace = selected ? places[selected] : undefined;

  return (
    <div className={styles.view}>
      <style>{statusStyles(marks, selected)}</style>
      {/* Top on narrow screens; above the list in the side column on wide ones. */}
      <input
        ref={search}
        type="search"
        className={styles.search}
        aria-label={messages.list.search}
        aria-keyshortcuts="/"
        placeholder={messages.list.searchPlaceholder}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setQuery('');
        }}
      />
      <div className={styles.mapColumn}>
        <MapLegend marks={marks} />

        {/* Clicks are handled once for the whole map; keyboard users use the list (SPEC.md §5.3). */}
        <div className={styles.canvas} onClick={handleClick}>
          {children}
          <p className={styles.hint}>{messages.map.tapHint}</p>
        </div>

        <div className={styles.messages} role="status">
          {note && <p className={styles.note}>{note}</p>}
          {saveFailed && <p className={styles.error}>{messages.map.saveError}</p>}
          {undo && (
            <UndoToast
              text={undo.text}
              onDismiss={dismissUndo}
              onUndo={() => {
                void restore(undo.code, undo.previous);
                setUndo(undefined);
              }}
            />
          )}
        </div>
      </div>

      {/* Below the map on narrow screens; a side column on wide screens. */}
      <div className={styles.sideColumn}>
        {selected && selectedPlace && (
          <StatusPanel
            placeName={selectedPlace.name}
            status={byCode.get(selected)?.status}
            onChoose={(status) => choose(selected, status)}
            onClose={() => setSelected(undefined)}
          />
        )}
        <CountryList
          marks={marks}
          byCode={byCode}
          query={query}
          selected={selected}
          onSelect={(code) => {
            setNote(undefined);
            setSelected(code);
          }}
          onChoose={choose}
        />
      </div>
    </div>
  );
}
