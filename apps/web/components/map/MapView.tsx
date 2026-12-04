'use client';

import { useState, type MouseEvent, type ReactNode } from 'react';
import type { CountryCode } from '@postcards/core';
import type { MarksRepository } from '@postcards/data';
import { format, getMessages } from '@postcards/i18n';
import { marksRepository } from '../../lib/repositories';
import { MapLegend } from './MapLegend';
import styles from './MapView.module.css';
import type { PlaceInfo } from './places';
import { StatusPanel } from './StatusPanel';
import { statusStyles } from './statusStyles';
import { useMarks } from './useMarks';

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
  const messages = getMessages();
  const { marks, byCode, saveFailed, setStatus, remove } = useMarks(repository);
  const [selected, setSelected] = useState<CountryCode>();
  const [note, setNote] = useState<string>();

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
      <MapLegend marks={marks} />

      <div className={styles.stage}>
        {/* Clicks are handled once for the whole map; keyboard access comes with zoom (3b). */}
        <div className={styles.canvas} onClick={handleClick}>
          {children}
          <p className={styles.hint}>{messages.map.tapHint}</p>
        </div>

        {selected && selectedPlace && (
          <StatusPanel
            placeName={selectedPlace.name}
            status={byCode.get(selected)?.status}
            onChoose={(status) => void setStatus(selected, status)}
            onRemove={() => {
              void remove(selected);
              setSelected(undefined);
            }}
            onClose={() => setSelected(undefined)}
          />
        )}
      </div>

      <div className={styles.messages} role="status">
        {note && <p className={styles.note}>{note}</p>}
        {saveFailed && <p className={styles.error}>{messages.map.saveError}</p>}
      </div>
    </div>
  );
}
