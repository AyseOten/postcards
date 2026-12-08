import { isRareCountry, type CountryCode } from '@postcards/core';
import { STAMP_INKS, type StampInkKey } from '@postcards/tokens';
import { StatusIcon } from '../map/StatusIcon';
import { nativeCountryName } from '../../lib/native-name';
import styles from './PostageStamp.module.css';
import { STAMP_ILLUSTRATIONS } from './stamp-illustrations';

function hashCode(code: string): number {
  let hash = 0;
  for (const char of code) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return hash;
}

/**
 * The stamp's ink (tokens STAMP_INKS: coral, teal, navy, slate, sand), the same for a country
 * every time; neighbours in the grid rarely share one (ADR 0025).
 */
export function stampInk(code: string): StampInkKey {
  return STAMP_INKS[(hashCode(code) * 7 + code.charCodeAt(1)) % STAMP_INKS.length] ?? 'sky';
}

interface PostageStampProps {
  code: CountryCode;
  name: string;
  /** The first-visit year, shown on the postmark; without it the postmark shows the code. */
  year?: number;
  lived?: boolean;
  /** Not been there yet: a faded grey stamp. */
  state?: 'visited' | 'unvisited';
  /** False for places drawn as dots on the map: the code stands in for the outline. */
  outline?: boolean;
  /**
   * "card": the album's simple card from the Stitch design (2026-12-08): native name and the code
   * in a ring on top, the outline, the name and the year; no perforation or postmark.
   */
  variant?: 'stamp' | 'card';
}

/**
 * A passport stamp (Phase 1 spec §5.5, ADR 0025), drawn only in code: a perforated rectangular
 * stamp in one ink, its name in its own language on top ("ITALIA"), the country's outline as a
 * line drawing (or its picture from
 * STAMP_ILLUSTRATIONS), the name, wavy lines under the picture and a round, wavy postmark in the
 * corner. Rare countries get a thin gold edge.
 */
export function PostageStamp({
  code,
  name,
  year,
  lived = false,
  state = 'visited',
  outline = true,
  variant = 'stamp',
}: PostageStampProps) {
  const Illustration = STAMP_ILLUSTRATIONS[code];
  const native = nativeCountryName(code);
  return (
    <span
      className={styles.stamp}
      data-ink={stampInk(code)}
      data-state={state}
      data-variant={variant}
      data-rare={(state === 'visited' && isRareCountry(code)) || undefined}
    >
      {native && (
        <span className={styles.native} lang={native.lang} dir="auto" aria-hidden="true">
          {native.name}
        </span>
      )}
      <span className={styles.picture} aria-hidden="true">
        {Illustration ? (
          <span className={styles.illustration}>
            <Illustration />
          </span>
        ) : outline ? (
          <span
            className={styles.outline}
            style={{ ['--shape' as string]: `url(/api/stamp/${code.toLowerCase()})` }}
          />
        ) : (
          <span className={styles.code}>{code}</span>
        )}
        <span className={styles.waves} />
      </span>
      <span className={styles.name}>{name}</span>
      {variant === 'card' && (
        <>
          <span className={styles.ring} aria-hidden="true">
            {code}
          </span>
          {year && <span className={styles.year}>{year}</span>}
        </>
      )}
      {variant === 'stamp' && state === 'visited' && (
        <span className={styles.postmark} aria-hidden="true">
          {lived && <StatusIcon status="lived" className={styles.lived} />}
          {year ?? code}
        </span>
      )}
    </span>
  );
}
