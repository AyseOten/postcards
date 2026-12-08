import { LocalPreferencesRepository } from './preferences-repository';
import { LocalRatesRepository, RATES_STORAGE_KEY } from './rates-repository';
import { memoryStorage, throwingStorage } from './test-storage';

describe('LocalRatesRepository (Phase 3 spec §5.6)', () => {
  it('keeps the last rates for offline use, dropping anything invalid', async () => {
    const { storage, items } = memoryStorage();
    await new LocalRatesRepository(() => storage).set({
      date: '2026-12-05',
      perEuro: { USD: 1.1, TRY: 36, bad: 2, JPY: -1 } as Record<string, number>,
    });
    expect(JSON.parse(items.get(RATES_STORAGE_KEY) ?? '{}')).toEqual({
      date: '2026-12-05',
      perEuro: { USD: 1.1, TRY: 36 },
    });
    await expect(new LocalRatesRepository(() => storage).get()).resolves.toEqual({
      date: '2026-12-05',
      perEuro: { USD: 1.1, TRY: 36 },
    });
  });

  it('works for the session when storage is blocked', async () => {
    const repo = new LocalRatesRepository(() => throwingStorage);
    await expect(repo.get()).resolves.toBeUndefined();
    await repo.set({ date: '2026-12-05', perEuro: { USD: 1.1 } });
    await expect(repo.get()).resolves.toEqual({ date: '2026-12-05', perEuro: { USD: 1.1 } });
  });
});

describe('home currency preference (Phase 3 spec §5.6)', () => {
  it('is unset at first, then remembered, keeping the other preferences', async () => {
    const { storage } = memoryStorage();
    const prefs = new LocalPreferencesRepository(() => storage);
    await expect(prefs.getHomeCurrency()).resolves.toBeUndefined();
    await prefs.setTheme('dark');
    await prefs.setHomeCurrency('usd');
    const again = new LocalPreferencesRepository(() => storage);
    await expect(again.getHomeCurrency()).resolves.toBe('USD');
    await expect(again.getTheme()).resolves.toBe('dark');
    await expect(prefs.setHomeCurrency('dollars')).rejects.toThrow();
  });
});
