import { act, render, screen } from '@testing-library/react';
import type { ForecastStep, Trip } from '@postcards/core';
import type { CachedForecast, WeatherRepository } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { I18nProvider } from '../components/I18nProvider';
import { TripWeather } from '../components/trips/TripWeather';

const m = getMessages('tr');
const day = (offset: number) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const today = day(0);
const trip = (start: string): Trip => ({
  id: 't',
  title: 'Japonya',
  start,
  end: start,
  stops: [{ id: 's', countryCode: 'JP' }],
  flights: [{ id: 'f', from: 'IST', to: 'NRT' }],
  expenses: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});
/** Steps in the afternoon in Tokyo (UTC+9) on a day. */
const steps = (date: string, symbol: string, temp: number): ForecastStep[] => [
  // 12:00 and 18:00 in Tokyo: the six-hour rain amounts that start then add up to the day.
  { time: `${date}T03:00:00Z`, temp, symbol, mm: 2.5 },
  { time: `${date}T09:00:00Z`, temp: temp - 4, symbol, mm: 0 },
];

function memoryWeather(initial?: CachedForecast) {
  let stored = initial;
  const repo: WeatherRepository = {
    get: jest.fn(async () => stored),
    set: jest.fn(async (_lat, _lon, forecast) => {
      stored = forecast;
    }),
  };
  return repo;
}

async function show(t: Trip, repository: WeatherRepository) {
  render(
    <I18nProvider locale="tr" messages={m}>
      <TripWeather trip={t} today={today} repository={repository} />
    </I18nProvider>,
  );
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
}

describe('Hava ve saat (Phase 3.5 spec §5.5)', () => {
  const original = global.fetch;
  afterEach(() => {
    global.fetch = original;
  });

  it('shows the time at the destination and the days of the trip within the forecast', async () => {
    const date = day(2);
    const fetchMock = jest.fn(async () => ({
      ok: true,
      json: async () => ({ steps: steps(date, 'lightrain', 11) }),
    }));
    global.fetch = fetchMock as unknown as typeof fetch;
    const repo = memoryWeather();
    await show(trip(date), repo);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/^\/api\/weather\?lat=35\.7\d&lon=140\.39$/),
    );
    expect(screen.getByText(/^Tokyo \d{2}:\d{2} · /)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Yağmurlu' })).toBeInTheDocument();
    expect(screen.getByText('11°/7°')).toBeInTheDocument();
    expect(screen.getByText('2,5 mm')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: m.weather.credit })).toHaveAttribute(
      'href',
      'https://www.met.no/en',
    );
    expect(repo.set).toHaveBeenCalled();
  });

  it('does not ask again within an hour', async () => {
    const date = day(1);
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    await show(
      trip(date),
      memoryWeather({ at: new Date().toISOString(), steps: steps(date, 'clearsky_day', 9) }),
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole('img', { name: 'Güneşli' })).toBeInTheDocument();
  });

  it('falls back to an older forecast when MET Norway cannot be reached', async () => {
    const date = day(1);
    global.fetch = jest.fn(
      async () => new Response('', { status: 502 }),
    ) as unknown as typeof fetch;
    const old = new Date(Date.now() - 3 * 3600_000).toISOString();
    await show(trip(date), memoryWeather({ at: old, steps: steps(date, 'cloudy', 8) }));
    expect(screen.getByRole('img', { name: 'Bulutlu' })).toBeInTheDocument();
  });

  it('says when the trip is too far for a forecast, and does not ask', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    await show(trip(day(20)), memoryWeather());
    expect(screen.getByText(m.weather.later)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText(/^Tokyo \d{2}:\d{2}/)).toBeInTheDocument();
  });
});
