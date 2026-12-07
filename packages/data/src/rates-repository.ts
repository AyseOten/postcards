import type { Rates } from '@postcards/core';
import { browserLocalStorage, type KeyValueStorage } from './storage';

/** localStorage key for the last exchange rates (Phase 3 spec §4, §5.6). */
export const RATES_STORAGE_KEY = 'postcards.rates.v1';

/**
 * The last ECB reference rates the device saw, so spending totals work offline (Phase 3 spec
 * §5.6). Only rates are kept: nothing about the user.
 */
export interface RatesRepository {
  get(): Promise<Rates | undefined>;
  set(rates: Rates): Promise<void>;
}

function parseRates(raw: unknown): Rates | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const { date, perEuro } = raw as Record<string, unknown>;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;
  if (typeof perEuro !== 'object' || perEuro === null) return undefined;
  const clean: Record<string, number> = {};
  for (const [code, value] of Object.entries(perEuro)) {
    if (
      /^[A-Z]{3}$/.test(code) &&
      typeof value === 'number' &&
      Number.isFinite(value) &&
      value > 0
    ) {
      clean[code] = value;
    }
  }
  return Object.keys(clean).length ? { date, perEuro: clean } : undefined;
}

export class LocalRatesRepository implements RatesRepository {
  private session: Rates | undefined;

  constructor(
    private readonly getStorage: () => KeyValueStorage | undefined = browserLocalStorage,
  ) {}

  async get(): Promise<Rates | undefined> {
    if (this.session) return this.session;
    try {
      const raw = this.getStorage()?.getItem(RATES_STORAGE_KEY);
      return raw ? parseRates(JSON.parse(raw)) : undefined;
    } catch {
      return undefined;
    }
  }

  async set(rates: Rates): Promise<void> {
    const clean = parseRates(rates);
    if (!clean) throw new Error('Invalid rates');
    this.session = clean;
    try {
      this.getStorage()?.setItem(RATES_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Storage full or blocked: the rates stay for this session.
    }
  }
}
