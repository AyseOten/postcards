'use client';

import { useState } from 'react';
import styles from './Flag.module.css';

/**
 * A country flag as an SVG image (flag-icons, MIT; see flags/README.md). Emoji flags are not
 * drawn on Windows, so they are not used. Decorative: the country name is always next to it.
 * If the file cannot be loaded (e.g. flags were not copied yet), the two-letter code is shown
 * in a small flag-shaped tile instead of an empty box.
 */
export function Flag({ code, className }: { code: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!/^[A-Z]{2}$/.test(code)) return null;
  const names = className ? `${styles.flag} ${className}` : styles.flag;
  if (failed) {
    return (
      <span className={`${names} ${styles.fallback}`} aria-hidden="true">
        {code}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny static SVGs; next/image adds nothing here
    <img
      className={names}
      src={`/flags/${code.toLowerCase()}.svg`}
      alt=""
      width={4}
      height={3}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}
