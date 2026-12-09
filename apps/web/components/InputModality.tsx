'use client';

import { useEffect } from 'react';

/**
 * Marks `<html data-input="pointer|keyboard">` by the last way the user interacted (2026-12-09,
 * product owner: no frames after a click). Focus rings then show for keyboard users only, who
 * need them to see where they are (WCAG 2.4.7); a mouse or a finger already knows.
 */
export function InputModality() {
  useEffect(() => {
    const root = document.documentElement;
    const pointer = () => root.setAttribute('data-input', 'pointer');
    const keyboard = (event: KeyboardEvent) => {
      if (
        event.key === 'Tab' ||
        event.key.startsWith('Arrow') ||
        event.key === 'Enter' ||
        event.key === ' '
      )
        root.setAttribute('data-input', 'keyboard');
    };
    window.addEventListener('pointerdown', pointer, true);
    window.addEventListener('keydown', keyboard, true);
    return () => {
      window.removeEventListener('pointerdown', pointer, true);
      window.removeEventListener('keydown', keyboard, true);
    };
  }, []);
  return null;
}
