import type { Trip } from '../trips';
import type { CountryMark } from '../types';
import { REPLAY_MS, replaySceneAt, replayScript, replayYears } from './index';

const at = '2026-01-01T00:00:00.000Z';
const trip = (extra: Partial<Trip>): Trip => ({
  id: 't',
  title: 'Gizli başlık',
  stops: [],
  flights: [],
  expenses: [],
  createdAt: at,
  updatedAt: at,
  ...extra,
});
const mark = (countryCode: string, firstVisitYear?: number): CountryMark => ({
  countryCode,
  status: 'visited',
  createdAt: at,
  ...(firstVisitYear ? { firstVisitYear } : {}),
});
const today = '2026-12-09';

const year = [
  trip({
    id: 'pt',
    title: 'Lizbon & Porto',
    start: '2026-09-14',
    end: '2026-09-21',
    stops: [
      { id: 'a', countryCode: 'PT', place: 'Lizbon' },
      { id: 'b', countryCode: 'ES', place: 'Vigo' },
    ],
    flights: [{ id: 'f', from: 'IST', to: 'LIS', date: '2026-09-14' }],
    expenses: [{ id: 'e', amount: 640, currency: 'EUR', category: 'stay', note: 'Alfama apart' }],
  }),
  trip({
    id: 'jp',
    start: '2026-04-04',
    end: '2026-04-15',
    stops: [{ id: 'a', countryCode: 'JP' }],
    flights: [{ id: 'f', from: 'IST', to: 'HND', date: '2026-04-04' }],
  }),
  trip({
    id: 'soon',
    start: '2026-12-20',
    end: '2026-12-28',
    stops: [{ id: 'a', countryCode: 'IS' }],
  }),
  trip({
    id: 'old',
    start: '2024-05-01',
    end: '2024-05-05',
    stops: [{ id: 'a', countryCode: 'ES' }],
  }),
];

describe('replayScript (Replay spec, 2026-12-09)', () => {
  it('tells the year in the order the trips began, with new countries first on the stamps', () => {
    const script = replayScript(2026, year, [mark('PT'), mark('ES', 2024), mark('JP')], today);
    expect(script?.trips.map((t) => t.id)).toEqual(['jp', 'pt']);
    expect(script?.countries).toEqual(['JP', 'PT', 'ES']);
    expect(script?.newCountries).toEqual(['JP', 'PT']);
    expect(script?.stamps).toEqual(['JP', 'PT', 'ES']);
    expect(script?.numbers).toEqual(
      expect.objectContaining({ trips: 2, countries: 3, newCountries: 2, continents: 2, days: 20 }),
    );
    expect(script?.numbers.km).toBeGreaterThan(8000);
    expect(script?.durationMs).toBe(15_000);
  });

  it('never carries upcoming trips, titles, spending, notes or exact dates (spec §5.5)', () => {
    const script = replayScript(2026, year, [], today);
    const json = JSON.stringify(script);
    expect(json).not.toContain('"IS"');
    expect(json).not.toContain('Gizli başlık');
    expect(json).not.toContain('Lizbon & Porto');
    expect(json).not.toContain('Alfama');
    expect(json).not.toContain('640');
    expect(json).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(script?.trips.find((t) => t.id === 'pt')?.month).toBe('2026-09');
  });

  it('offers photo slots for the longest trips first, and writes its lines from templates', () => {
    const script = replayScript(2026, year, [], today);
    expect(script?.photoSlots).toEqual(['jp', 'pt']);
    expect(script?.lines.map((l) => l.key)).toEqual([
      'opening',
      'countries',
      'firstTime',
      'longestFlight',
      'daysAway',
      'ending',
    ]);
    const longest = script?.lines.find((l) => l.key === 'longestFlight');
    expect(longest?.params).toEqual(
      expect.objectContaining({ from: 'IST', to: 'HND', fromCountry: 'TR', toCountry: 'JP' }),
    );
  });

  it('makes nothing for a year without a dated past trip', () => {
    expect(replayScript(2027, year, [], today)).toBeUndefined();
    expect(replayScript(2025, year, [], today)).toBeUndefined();
  });

  it('lists the years that can make one, newest first, and finds the scene at a moment', () => {
    expect(replayYears(year, today)).toEqual([2026, 2024]);
    expect(replaySceneAt(0).kind).toBe('opening');
    expect(replaySceneAt(7_000).kind).toBe('routes');
    expect(replaySceneAt(REPLAY_MS + 500).kind).toBe('ending');
  });
});
