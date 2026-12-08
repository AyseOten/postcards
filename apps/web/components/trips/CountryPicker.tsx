'use client';

import { useId, useState } from 'react';
import { getPlaceName, searchMarkable, type CountryCode } from '@postcards/core';
import { Flag } from '../Flag';
import { useLocale } from '../I18nProvider';
import styles from './Trips.module.css';

/**
 * A country search field with a short list of matches (Phase 3 spec §5.2): type, then pick.
 * Works with the keyboard (arrow keys and Enter) and names its results for screen readers.
 */
export function CountryPicker({
  label,
  placeholder,
  value,
  onPick,
}: {
  label: string;
  placeholder: string;
  value?: CountryCode;
  onPick: (code: CountryCode) => void;
}) {
  const locale = useLocale();
  const id = useId();
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const [query, setQuery] = useState(value ? name(value) : '');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const results = open && query.trim() ? searchMarkable(query).slice(0, 6) : [];

  function pick(code: CountryCode) {
    onPick(code);
    setQuery(name(code));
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
            if (chosen) pick(chosen.code);
          } else if (event.key === 'Escape') {
            setOpen(false);
          }
        }}
      />
      {results.length > 0 && (
        <ul id={`${id}-list`} role="listbox" className={styles.options} aria-label={label}>
          {results.map((country, index) => (
            <li
              key={country.code}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === active}
              className={styles.option}
              onPointerDown={(event) => {
                event.preventDefault();
                pick(country.code);
              }}
            >
              <span className={styles.optionFlag} aria-hidden="true">
                <Flag code={country.code} />
              </span>
              {name(country.code)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
