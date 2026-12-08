import type { Rates } from '@postcards/core';

/** The European Central Bank's daily reference rates (free, no key), against the euro. */
export const ECB_DAILY_URL = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml';

/**
 * Reads the ECB daily XML: `<Cube time="2026-12-05">` with `<Cube currency="USD" rate="1.05"/>`
 * rows. Returns undefined when the file has no date or no rates.
 */
export function parseEcbRates(xml: string): Rates | undefined {
  const date = /<Cube\s+time=['"](\d{4}-\d{2}-\d{2})['"]/.exec(xml)?.[1];
  if (!date) return undefined;
  const perEuro: Record<string, number> = {};
  for (const match of xml.matchAll(
    /<Cube\s+currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g,
  )) {
    const rate = Number(match[2]);
    if (match[1] && Number.isFinite(rate) && rate > 0) perEuro[match[1]] = rate;
  }
  return Object.keys(perEuro).length ? { date, perEuro } : undefined;
}
