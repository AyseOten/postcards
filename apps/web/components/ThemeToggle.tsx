'use client';

import { useEffect, useId, useState } from 'react';
import { THEME_PREFERENCES, type ThemePreference } from '@postcards/core';
import type { PreferencesRepository } from '@postcards/data';
import { THEME_ATTRIBUTE } from '@postcards/tokens';
import { preferencesRepository } from '../lib/repositories';
import styles from './ThemeToggle.module.css';
import { useMessages } from './I18nProvider';

/** Sets or clears the forced theme on <html>; "system" lets CSS follow prefers-color-scheme. */
export function applyTheme(theme: ThemePreference, root: HTMLElement = document.documentElement) {
  if (theme === 'system') root.removeAttribute(THEME_ATTRIBUTE);
  else root.setAttribute(THEME_ATTRIBUTE, theme);
}

interface ThemeToggleProps {
  repository?: PreferencesRepository;
  /** Icons only (names stay for screen readers and as a tooltip); for the header. */
  compact?: boolean;
}

/** 24×24 outline icons: half-filled circle (system), sun (light), moon (dark). */
const ICONS: Record<ThemePreference, string> = {
  system: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 3v18',
  light:
    'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  dark: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
};

/** System / light / dark switch. The choice is stored through the preferences repository. */
export function ThemeToggle({
  repository = preferencesRepository,
  compact = false,
}: ThemeToggleProps) {
  const messages = useMessages();
  const name = useId();
  const [theme, setTheme] = useState<ThemePreference>('system');

  useEffect(() => {
    let active = true;
    repository.getTheme().then((stored) => {
      if (active) setTheme(stored);
    });
    return () => {
      active = false;
    };
  }, [repository]);

  function choose(next: ThemePreference) {
    setTheme(next);
    applyTheme(next);
    void repository.setTheme(next);
  }

  return (
    <fieldset className={compact ? `${styles.toggle} ${styles.compact}` : styles.toggle}>
      <legend className={styles.legend}>{messages.theme.label}</legend>
      {THEME_PREFERENCES.map((option) => (
        <label
          key={option}
          className={styles.option}
          title={compact ? messages.theme[option] : undefined}
        >
          <input
            className={styles.input}
            type="radio"
            name={name}
            value={option}
            checked={theme === option}
            onChange={() => choose(option)}
          />
          {compact && (
            <svg
              viewBox="0 0 24 24"
              width="1.25em"
              height="1.25em"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d={ICONS[option]} />
            </svg>
          )}
          <span className={compact ? 'visually-hidden' : undefined}>{messages.theme[option]}</span>
        </label>
      ))}
    </fieldset>
  );
}
