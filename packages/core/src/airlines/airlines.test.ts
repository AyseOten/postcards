import { AIRLINES, airlineOf, airlineOfFlightNumber, getAirline, searchAirlines } from './index';

describe('airlines (2026-12-11)', () => {
  it('has unique two-character codes and https sites', () => {
    const codes = AIRLINES.map((a) => a.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const airline of AIRLINES) {
      expect(airline.code).toMatch(/^[A-Z0-9]{2}$/);
      expect(airline.url).toMatch(/^https:\/\/[a-z0-9.-]+\.[a-z]+$/);
    }
  });

  it('finds the airline from the flight number', () => {
    expect(airlineOfFlightNumber('TK1846')?.name).toBe('Turkish Airlines');
    expect(airlineOfFlightNumber('sq 25')?.name).toBe('Singapore Airlines');
    expect(airlineOfFlightNumber('U2 8123')?.name).toBe('easyJet');
    expect(airlineOfFlightNumber('ZZ123')).toBeUndefined();
    expect(airlineOfFlightNumber('TK')).toBeUndefined();
  });

  it('prefers a typed name it knows, then the flight number', () => {
    expect(airlineOf({ airline: 'turkish airlines' })?.code).toBe('TK');
    expect(airlineOf({ airline: 'Bir yerel firma', flightNumber: 'PC2011' })?.code).toBe('PC');
    expect(airlineOf({ airline: 'Bir yerel firma' })).toBeUndefined();
    expect(getAirline('sq')?.url).toBe('https://www.singaporeair.com');
  });

  it('suggests airlines as you type', () => {
    expect(searchAirlines('türk hava')[0]?.code).toBe('TK');
    expect(airlineOf({ airline: 'THY' })?.code).toBe('TK');
    expect(searchAirlines('sing').map((a) => a.code)).toEqual(['SQ']);
    expect(searchAirlines('tk')[0]?.code).toBe('TK');
    expect(searchAirlines('air').length).toBeGreaterThan(1);
    expect(searchAirlines('  ')).toEqual([]);
  });
});
