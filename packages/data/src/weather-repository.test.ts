import { LocalWeatherRepository, placeKey, WEATHER_STORAGE_KEY } from './weather-repository';
import { memoryStorage } from './test-storage';

describe('LocalWeatherRepository (Phase 3.5 spec §5.5)', () => {
  it('keeps the last forecast per rounded place', async () => {
    const { storage } = memoryStorage();
    const weather = new LocalWeatherRepository(() => storage);
    const forecast = {
      at: '2026-12-09T10:00:00.000Z',
      steps: [{ time: '2026-12-21T00:00:00Z', temp: 8 }],
    };
    await weather.set(35.7612, 140.3861, forecast);
    expect(await weather.get(35.76, 140.39)).toEqual(forecast);
    expect(await weather.get(41.26, 28.74)).toBeUndefined();
    expect(placeKey(35.7612, 140.3861)).toBe('35.76,140.39');
  });

  it('keeps only the newest eight places', async () => {
    const { storage } = memoryStorage();
    const weather = new LocalWeatherRepository(() => storage);
    for (let i = 0; i < 10; i++) {
      await weather.set(i, i, { at: `2026-12-09T10:0${i}:00.000Z`, steps: [] });
    }
    expect(await weather.get(0, 0)).toBeUndefined();
    expect(await weather.get(9, 9)).toBeDefined();
    expect(Object.keys(JSON.parse(storage.getItem(WEATHER_STORAGE_KEY) ?? '{}'))).toHaveLength(8);
  });

  it('ignores a broken store', async () => {
    const { storage } = memoryStorage();
    storage.setItem(WEATHER_STORAGE_KEY, 'not json');
    expect(await new LocalWeatherRepository(() => storage).get(1, 1)).toBeUndefined();
  });
});
