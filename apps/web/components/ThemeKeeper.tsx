'use client';

import { useEffect } from 'react';
import type { PreferencesRepository } from '@postcards/data';
import { preferencesRepository } from '../lib/repositories';
import { applyTheme } from './ThemeToggle';

/**
 * Keeps the stored light/dark choice on <html> (bug, 2026-12-07: switching the language in dark
 * mode turned the page light). Moving to another language renders the root layout again, and
 * React drops the attribute the head script had set; this puts it back after every such render.
 */
export function ThemeKeeper({
  locale,
  repository = preferencesRepository,
}: {
  locale: string;
  repository?: PreferencesRepository;
}) {
  useEffect(() => {
    let active = true;
    void repository.getTheme().then((theme) => {
      if (active) applyTheme(theme);
    });
    return () => {
      active = false;
    };
  }, [locale, repository]);
  return null;
}
