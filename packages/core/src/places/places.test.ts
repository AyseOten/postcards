import type { Trip } from '../trips';
import {
  capitalOf,
  cleanTime,
  dayIn,
  forecastDays,
  hoursAhead,
  parseMetForecast,
  summarizeForecast,
  utcOffsetMinutes,
  weatherIcon,
  weatherPlace,
  type AirportPoint,
} from './index';

const AIRPORTS: Record<string, AirportPoint> = {
  IST: { lat: 41.26, lon: 28.74, city: 'Istanbul', countryCode: 'TR' },
  NRT: { lat: 35.76, lon: 140.39, city: 'Narita', countryCode: 'JP' },
  AYT: { lat: 36.9, lon: 30.8, city: 'Antalya', countryCode: 'TR' },
};
const airport = (code: string) => AIRPORTS[code];
const trip = (extra: Partial<Trip> = {}): Trip => ({
  id: 't',
  title: 'Japonya',
  start: '2026-12-21',
  end: '2026-12-28',
  stops: [],
  flights: [],
  expenses: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});

describe('capitals and time (Phase 3.5 spec §5.5)', () => {
  it('knows every capital it needs, with its time zone', () => {
    expect(capitalOf('JP')).toEqual({
      lat: expect.closeTo(35.69, 1),
      lon: expect.closeTo(139.69, 1),
      timeZone: 'Asia/Tokyo',
      name: { en: 'Tokyo', tr: 'Tokyo' },
    });
    expect(capitalOf('TR')?.timeZone).toBe('Europe/Istanbul');
    expect(capitalOf('TR')?.name.tr).toBe('Ankara');
    expect(capitalOf('AQ')).toBeUndefined();
  });

  it('gives the offset and the difference between two zones, summer time included', () => {
    const winter = new Date('2026-12-21T12:00:00Z');
    expect(utcOffsetMinutes('Asia/Tokyo', winter)).toBe(540);
    expect(utcOffsetMinutes('America/New_York', winter)).toBe(-300);
    // Half and quarter hours, worked out from the wall clock (no 'longOffset' on the phone).
    expect(utcOffsetMinutes('Asia/Kolkata', winter)).toBe(330);
    expect(utcOffsetMinutes('Asia/Kathmandu', winter)).toBe(345);
    expect(utcOffsetMinutes('UTC', winter)).toBe(0);
    expect(hoursAhead('Asia/Tokyo', 'Europe/Istanbul', winter)).toBe(6);
    expect(hoursAhead('Europe/London', 'Europe/Istanbul', winter)).toBe(-3);
    expect(hoursAhead('Europe/London', 'Europe/Istanbul', new Date('2026-07-01T12:00:00Z'))).toBe(
      -2,
    );
    expect(hoursAhead('Asia/Kolkata', 'Europe/Istanbul', winter)).toBe(2.5);
  });

  it('tells the day in a zone', () => {
    expect(dayIn('Asia/Tokyo', new Date('2026-12-21T20:00:00Z'))).toBe('2026-12-22');
    expect(dayIn('Europe/Istanbul', new Date('2026-12-21T20:00:00Z'))).toBe('2026-12-21');
  });
});

describe('where to ask the weather for', () => {
  it('uses the airport a flight lands at in the next stop’s country, named after the capital when near it', () => {
    const t = trip({
      stops: [{ id: 's', countryCode: 'JP', place: 'Kyoto' }],
      flights: [{ id: 'f', from: 'IST', to: 'NRT' }],
    });
    expect(weatherPlace(t, '2026-12-10', 'tr', airport)).toEqual({
      countryCode: 'JP',
      lat: 35.76,
      lon: 140.39,
      name: 'Tokyo',
      timeZone: 'Asia/Tokyo',
    });
  });

  it('keeps the airport’s own city far from the capital', () => {
    const t = trip({
      stops: [{ id: 's', countryCode: 'TR' }],
      flights: [{ id: 'f', from: 'NRT', to: 'AYT' }],
    });
    expect(weatherPlace(t, '2026-12-10', 'tr', airport)).toMatchObject({
      name: 'Antalya',
      lat: 36.9,
      timeZone: 'Europe/Istanbul',
    });
  });

  it('falls back to the capital, and picks the stop still ahead', () => {
    const t = trip({
      stops: [
        { id: 'a', countryCode: 'IT', arrival: '2026-12-21', departure: '2026-12-24' },
        { id: 'b', countryCode: 'FR', arrival: '2026-12-24', departure: '2026-12-28' },
      ],
    });
    expect(weatherPlace(t, '2026-12-10', 'tr')?.name).toBe('Roma');
    expect(weatherPlace(t, '2026-12-25', 'en')).toMatchObject({
      countryCode: 'FR',
      name: 'Paris',
      timeZone: 'Europe/Paris',
    });
  });

  it('has no place without a stop or a flight', () => {
    expect(weatherPlace(trip(), '2026-12-10', 'tr')).toBeUndefined();
  });
});

describe('forecast days', () => {
  it('keeps only the trip days within the nine-day window', () => {
    expect(forecastDays(trip(), '2026-12-15')).toEqual(['2026-12-21', '2026-12-22', '2026-12-23']);
    expect(forecastDays(trip(), '2026-12-01')).toEqual([]);
    expect(forecastDays(trip(), '2026-12-24')).toEqual([
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
      '2026-12-28',
    ]);
  });
});

describe('summarizing a MET Norway forecast', () => {
  it('maps MET symbols to our seven icons', () => {
    expect(weatherIcon('clearsky_day')).toBe('sun');
    expect(weatherIcon('fair_night')).toBe('sun');
    expect(weatherIcon('partlycloudy_day')).toBe('partly');
    expect(weatherIcon('cloudy')).toBe('cloud');
    expect(weatherIcon('fog')).toBe('fog');
    expect(weatherIcon('lightrainshowers_day')).toBe('rain');
    expect(weatherIcon('heavysleet')).toBe('snow');
    expect(weatherIcon('rainandthunder')).toBe('storm');
  });

  it('gives each day its high, low, daytime sky and chance of rain, in local time', () => {
    // 2026-12-21 in Tokyo (UTC+9): 00:00–23:59 local is 15:00 the day before to 14:59 UTC.
    const steps = [
      // Local 00:00, 09:00, 12:00, 21:00 on the 21st: the windows from 00:00 (0), 09:00 (2.3)
      // and 21:00 (0) count; 12:00 falls inside the 09:00 window.
      { time: '2026-12-20T15:00:00Z', temp: 3.4, symbol: 'clearsky_night', rain: 0, mm: 0 },
      { time: '2026-12-21T00:00:00Z', temp: 8.6, symbol: 'partlycloudy_day', rain: 12, mm: 2.3 },
      { time: '2026-12-21T03:00:00Z', temp: 10.6, symbol: 'lightrain', rain: 64, mm: 9 },
      { time: '2026-12-21T12:00:00Z', temp: 5, symbol: 'clearsky_night', rain: 0, mm: 0 },
      { time: '2026-12-21T15:00:00Z', temp: 2, symbol: 'clearsky_night', mm: 0 },
      // Outside the Nordics MET gives no chance of rain: only the amount.
      { time: '2026-12-22T03:00:00Z', temp: 9, symbol: 'clearsky_day', mm: 0 },
    ];
    expect(
      summarizeForecast(steps, 'Asia/Tokyo', ['2026-12-21', '2026-12-22', '2026-12-23']),
    ).toEqual([
      { date: '2026-12-21', icon: 'rain', high: 11, low: 3, rain: 60, mm: 2.3 },
      { date: '2026-12-22', icon: 'sun', high: 9, low: 2, mm: 0 },
    ]);
  });
});

describe('reading MET Norway', () => {
  it('keeps the time, temperature, sky and chance of rain, and skips broken steps', () => {
    const raw = {
      properties: {
        timeseries: [
          {
            time: '2026-12-21T00:00:00Z',
            data: {
              instant: { details: { air_temperature: 8.6, wind_speed: 3 } },
              next_1_hours: { summary: { symbol_code: 'fair_day' } },
              next_6_hours: {
                summary: { symbol_code: 'lightrain' },
                details: { probability_of_precipitation: 64.2, precipitation_amount: 1.4 },
              },
            },
          },
          { time: '2026-12-21T01:00:00Z', data: { instant: { details: {} } } },
          { time: 'not a time', data: {} },
          'nonsense',
        ],
      },
    };
    expect(parseMetForecast(raw)).toEqual([
      { time: '2026-12-21T00:00:00Z', temp: 8.6, symbol: 'lightrain', rain: 64.2, mm: 1.4 },
      { time: '2026-12-21T01:00:00Z' },
    ]);
    expect(parseMetForecast(null)).toEqual([]);
    expect(parseMetForecast({ properties: {} })).toEqual([]);
  });
});

describe('typed times (2026-12-09)', () => {
  it('tidies what people type', () => {
    expect(cleanTime('1530')).toBe('15:30');
    expect(cleanTime('9')).toBe('09:00');
    expect(cleanTime('930')).toBe('09:30');
    expect(cleanTime('9:5')).toBe('09:05');
    expect(cleanTime('09.30')).toBe('09:30');
    expect(cleanTime(' 23:59 ')).toBe('23:59');
    expect(cleanTime('')).toBe('');
  });

  it('refuses what is not a time of day', () => {
    expect(cleanTime('24:00')).toBeUndefined();
    expect(cleanTime('1260')).toBeUndefined();
    expect(cleanTime('öğlen')).toBeUndefined();
    expect(cleanTime('12345')).toBeUndefined();
  });
});
