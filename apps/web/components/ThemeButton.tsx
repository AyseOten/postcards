'use client';

import { useEffect, useState } from 'react';
import type { PreferencesRepository } from '@postcards/data';
import { preferencesRepository } from '../lib/repositories';
import { useMessages } from './I18nProvider';
import styles from './ThemeButton.module.css';
import { ThemeIcon } from './ThemeIcon';
import { applyTheme } from './ThemeToggle';

type Mode = 'light' | 'dark';

function systemMode(): Mode {
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

/**
 * One small day/night button for the header. Shows the current mode; a tap switches to the
 * other one and remembers it. "Auto" (follow the system) stays available in Pasaport → Ayarlar.
 */
export function ThemeButton({
  repository = preferencesRepository,
}: {
  repository?: PreferencesRepository;
}) {
  const messages = useMessages();
  const [mode, setMode] = useState<Mode>('light');

  useEffect(() => {
    let active = true;
    repository.getTheme().then((stored) => {
      if (active) setMode(stored === 'system' ? systemMode() : stored);
    });
    return () => {
      active = false;
    };
  }, [repository]);

  const label = mode === 'dark' ? messages.theme.toLight : messages.theme.toDark;

  return (
    <button
      type="button"
      className={styles.button}
      aria-label={label}
      title={label}
      onClick={() => {
        const next: Mode = mode === 'dark' ? 'light' : 'dark';
        setMode(next);
        applyTheme(next);
        void repository.setTheme(next);
      }}
    >
      <ThemeIcon theme={mode} />
    </button>
  );
}
