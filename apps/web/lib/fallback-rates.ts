import type { Rates } from '@postcards/core';

/**
 * A second, free source for the currencies the ECB does not publish (2026-12-08, e.g. MVR):
 * Fawaz Ahmed's exchange-api, CC0, no key or account, daily, served from jsDelivr with a
 * Cloudflare Pages mirror. Only used to fill gaps; the ECB rate wins where both exist.
 */
export const FALLBACK_RATES_URLS = [
  'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.json',
  'https://latest.currency-api.pages.dev/v1/currencies/eur.json',
] as const;

/**
 * Reads `{ "date": "2026-12-08", "eur": { "mvr": 16.7, ... } }`: three-letter codes only, in
 * capitals, with a positive rate (the file also lists crypto and metals, which are skipped).
 */
export function parseFallbackRates(json: unknown): Rates | undefined {
  if (typeof json !== 'object' || json === null) return undefined;
  const { date, eur } = json as { date?: unknown; eur?: unknown };
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;
  if (typeof eur !== 'object' || eur === null) return undefined;
  const perEuro: Record<string, number> = {};
  for (const [code, rate] of Object.entries(eur as Record<string, unknown>)) {
    if (!/^[a-z]{3}$/.test(code)) continue;
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) continue;
    perEuro[code.toUpperCase()] = rate;
  }
  return Object.keys(perEuro).length ? { date, perEuro } : undefined;
}
