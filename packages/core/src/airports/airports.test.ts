import { isMarkable } from '../countries';
import { AIRPORTS_SOURCE_DATE, distanceKm, flightKm, getAirport, searchAirports } from './index';
import { AIRPORTS } from './airports.generated';

describe('airport data (ADR 0015)', () => {
  it('has thousands of airports with unique IATA codes and real coordinates', () => {
    expect(AIRPORTS.length).toBeGreaterThan(4000);
    const codes = new Set<string>();
    for (const [code, name, , country, lat, lon] of AIRPORTS) {
      expect(code).toMatch(/^[A-Z]{3}$/);
      expect(codes.has(code)).toBe(false);
      codes.add(code);
      expect(name.length).toBeGreaterThan(0);
      expect(country).toMatch(/^[A-Z]{2}$/);
      expect(Math.abs(lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(lon)).toBeLessThanOrEqual(180);
    }
    expect(AIRPORTS_SOURCE_DATE).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('knows the big airports, in our countries', () => {
    for (const [code, country] of [
      ['IST', 'TR'],
      ['SAW', 'TR'],
      ['HND', 'JP'],
      ['JFK', 'US'],
      ['CDG', 'FR'],
    ]) {
      expect(getAirport(code ?? '')?.countryCode).toBe(country);
      expect(isMarkable(country ?? '')).toBe(true);
    }
  });
});

describe('airport search (Phase 3 spec §5.3)', () => {
  it('puts the exact code first, and works with city names and accents', () => {
    expect(searchAirports('ist')[0]?.code).toBe('IST');
    expect(searchAirports('istanbul').map((a) => a.code)).toEqual(
      expect.arrayContaining(['IST', 'SAW']),
    );
    expect(searchAirports('Haneda')[0]?.code).toBe('HND');
    expect(searchAirports('zürich')[0]?.code).toBe('ZRH');
    expect(searchAirports('')).toEqual([]);
  });
});

describe('distance (Phase 3 spec §5.3)', () => {
  it('measures great-circle km', () => {
    expect(distanceKm({ lat: 0, lon: 0 }, { lat: 0, lon: 1 })).toBeCloseTo(111.2, 0);
    const istHnd = flightKm('IST', 'HND') ?? 0;
    expect(istHnd).toBeGreaterThan(8800);
    expect(istHnd).toBeLessThan(9100);
    expect(flightKm('IST', 'ZZZ')).toBeUndefined();
  });
});
