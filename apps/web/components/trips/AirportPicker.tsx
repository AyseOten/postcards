'use client';

import { useId, useState } from 'react';
import { getAirport, searchAirports, type Airport } from '@postcards/core/airports';
import styles from './Trips.module.css';

const describe = (a: Airport) => `${a.code} · ${a.city || a.name}`;

/**
 * An airport search field (Phase 3 spec §5.3): by IATA code, city or airport name, without regard
 * to case or accents. Works with the keyboard like the country picker.
 */
export function AirportPicker({
  label,
  placeholder,
  value,
  onPick,
}: {
  label: string;
  placeholder: string;
  value?: string;
  onPick: (code: string) => void;
}) {
  const id = useId();
  const initial = value ? getAirport(value) : undefined;
  const [query, setQuery] = useState(initial ? describe(initial) : '');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const results = open && query.trim() ? searchAirports(query, 6) : [];

  function pick(airport: Airport) {
    onPick(airport.code);
    setQuery(describe(airport));
    setOpen(false);
  }

  return (
    <div className={styles.picker}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <input
        id={id}
        className={styles.input}
        value={query}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={results.length > 0}
        aria-controls={`${id}-list`}
        aria-activedescendant={results.length ? `${id}-${active}` : undefined}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          setActive(0);
        }}
        onKeyDown={(event) => {
          if (!results.length) return;
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActive((a) => Math.min(a + 1, results.length - 1));
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (event.key === 'Enter') {
            event.preventDefault();
            const chosen = results[active];
            if (chosen) pick(chosen);
          } else if (event.key === 'Escape') {
            setOpen(false);
          }
        }}
      />
      {results.length > 0 && (
        <ul id={`${id}-list`} role="listbox" className={styles.options} aria-label={label}>
          {results.map((airport, index) => (
            <li
              key={airport.code}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === active}
              className={styles.option}
              onPointerDown={(event) => {
                event.preventDefault();
                pick(airport);
              }}
            >
              <strong className={styles.code}>{airport.code}</strong>
              <span className={styles.optionText}>
                {airport.city ? `${airport.city} · ` : ''}
                {airport.name}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
