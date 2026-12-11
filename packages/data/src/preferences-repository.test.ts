import type { ThemePreference } from '@postcards/core';
import {
  DEFAULT_THEME,
  LocalPreferencesRepository,
  parseStoredTheme,
  PREFERENCES_STORAGE_KEY,
} from './preferences-repository';
import { memoryStorage, throwingStorage } from './test-storage';

describe('parseStoredTheme', () => {
  it.each<[string | null | undefined, ThemePreference]>([
    [null, 'system'],
    [undefined, 'system'],
    ['', 'system'],
    ['{"theme":"dark"}', 'dark'],
    ['{"theme":"light"}', 'light'],
    ['{"theme":"system"}', 'system'],
    ['{"theme":"blue"}', 'system'],
    ['{"theme":1}', 'system'],
    ['null', 'system'],
    ['not json', 'system'],
  ])('%p → %s', (raw, expected) => {
    expect(parseStoredTheme(raw)).toBe(expected);
  });
});

describe('LocalPreferencesRepository', () => {
  it('defaults to "system"', async () => {
    const { storage } = memoryStorage();
    expect(DEFAULT_THEME).toBe('system');
    await expect(new LocalPreferencesRepository(() => storage).getTheme()).resolves.toBe('system');
  });

  it('stores the choice under postcards.preferences.v1', async () => {
    const { storage, items } = memoryStorage();
    await new LocalPreferencesRepository(() => storage).setTheme('dark');
    expect(PREFERENCES_STORAGE_KEY).toBe('postcards.preferences.v1');
    expect(items.get(PREFERENCES_STORAGE_KEY)).toBe('{"theme":"dark"}');
  });

  it('remembers the choice across instances (page reloads)', async () => {
    const { storage } = memoryStorage();
    await new LocalPreferencesRepository(() => storage).setTheme('light');
    await expect(new LocalPreferencesRepository(() => storage).getTheme()).resolves.toBe('light');
  });

  it('ignores invalid stored data', async () => {
    const { storage } = memoryStorage({ [PREFERENCES_STORAGE_KEY]: '{broken' });
    await expect(new LocalPreferencesRepository(() => storage).getTheme()).resolves.toBe('system');
  });

  it('works for the session when storage is missing', async () => {
    const repository = new LocalPreferencesRepository(() => undefined);
    await expect(repository.getTheme()).resolves.toBe('system');
    await repository.setTheme('dark');
    await expect(repository.getTheme()).resolves.toBe('dark');
  });

  it('works for the session when storage throws', async () => {
    const repository = new LocalPreferencesRepository(() => throwingStorage);
    await expect(repository.getTheme()).resolves.toBe('system');
    await expect(repository.setTheme('light')).resolves.toBeUndefined();
    await expect(repository.getTheme()).resolves.toBe('light');
  });

  it('rejects unknown values', async () => {
    const repository = new LocalPreferencesRepository(() => undefined);
    await expect(repository.setTheme('blue' as ThemePreference)).rejects.toThrow();
  });

  it('remembers the map view and keeps the theme next to it', async () => {
    const { storage, items } = memoryStorage();
    const repository = new LocalPreferencesRepository(() => storage);
    await expect(repository.getMapView()).resolves.toBe('flat');
    await repository.setTheme('dark');
    await repository.setMapView('globe');
    expect(JSON.parse(items.get(PREFERENCES_STORAGE_KEY) ?? '')).toEqual({
      theme: 'dark',
      mapView: 'globe',
    });
    const reloaded = new LocalPreferencesRepository(() => storage);
    await expect(reloaded.getMapView()).resolves.toBe('globe');
    await expect(reloaded.getTheme()).resolves.toBe('dark');
  });

  it('falls back to the flat map for unknown or blocked data', async () => {
    const { storage } = memoryStorage({ [PREFERENCES_STORAGE_KEY]: '{"mapView":"cube"}' });
    await expect(new LocalPreferencesRepository(() => storage).getMapView()).resolves.toBe('flat');
    const blocked = new LocalPreferencesRepository(() => throwingStorage);
    await blocked.setMapView('globe');
    await expect(blocked.getMapView()).resolves.toBe('globe');
  });

  describe('celebrated keys (SPEC.md §5.10)', () => {
    it('starts empty and remembers added keys once, next to the other preferences', async () => {
      const { storage, items } = memoryStorage();
      const repository = new LocalPreferencesRepository(() => storage);
      await repository.setTheme('dark');
      await expect(repository.getCelebrated()).resolves.toEqual(new Set());
      await repository.addCelebrated(['collection:first-5', 'title:passport-collector']);
      await repository.addCelebrated(['collection:first-5']);
      const reloaded = new LocalPreferencesRepository(() => storage);
      await expect(reloaded.getCelebrated()).resolves.toEqual(
        new Set(['collection:first-5', 'title:passport-collector']),
      );
      expect(JSON.parse(items.get(PREFERENCES_STORAGE_KEY) ?? '{}').theme).toBe('dark');
    });

    it('ignores broken stored values', async () => {
      const { storage } = memoryStorage();
      storage.setItem(PREFERENCES_STORAGE_KEY, '{"celebrated":["continent:AS",3,null]}');
      await expect(new LocalPreferencesRepository(() => storage).getCelebrated()).resolves.toEqual(
        new Set(['continent:AS']),
      );
      storage.setItem(PREFERENCES_STORAGE_KEY, '{"celebrated":"continent:AS"}');
      await expect(new LocalPreferencesRepository(() => storage).getCelebrated()).resolves.toEqual(
        new Set(),
      );
    });

    it('keeps the keys for the session when storage is blocked', async () => {
      const blocked = new LocalPreferencesRepository(() => throwingStorage);
      await blocked.addCelebrated(['continent:EU']);
      await expect(blocked.getCelebrated()).resolves.toEqual(new Set(['continent:EU']));
    });
  });
});

describe('the account invitation snooze (Phase 4 spec §5.2)', () => {
  it('remembers "Daha sonra" with the other preferences, and ignores a broken value', async () => {
    const { storage, items } = memoryStorage();
    const repo = new LocalPreferencesRepository(() => storage);
    expect(await repo.getInviteSnoozedUntil()).toBeUndefined();
    await repo.setHomeCurrency('EUR');
    await repo.setInviteSnoozedUntil('2027-01-07T12:00:00.000Z');
    const fresh = new LocalPreferencesRepository(() => storage);
    expect(await fresh.getInviteSnoozedUntil()).toBe('2027-01-07T12:00:00.000Z');
    expect(await fresh.getHomeCurrency()).toBe('EUR');

    items.set(PREFERENCES_STORAGE_KEY, JSON.stringify({ inviteSnoozedUntil: 'yarın' }));
    expect(
      await new LocalPreferencesRepository(() => storage).getInviteSnoozedUntil(),
    ).toBeUndefined();
    await expect(repo.setInviteSnoozedUntil('yarın')).rejects.toThrow();
  });
});

describe('the phone app language (Phase 6 spec §4)', () => {
  it('remembers a chosen language, forgets it to follow the device, and ignores a broken value', async () => {
    const { storage, items } = memoryStorage();
    const repo = new LocalPreferencesRepository(() => storage);
    expect(await repo.getLanguage()).toBeUndefined();
    await repo.setTheme('dark');
    await repo.setLanguage('en');
    const fresh = new LocalPreferencesRepository(() => storage);
    expect(await fresh.getLanguage()).toBe('en');
    expect(await fresh.getTheme()).toBe('dark');

    await fresh.setLanguage(undefined);
    expect(await fresh.getLanguage()).toBeUndefined();
    expect(await new LocalPreferencesRepository(() => storage).getLanguage()).toBeUndefined();

    items.set(PREFERENCES_STORAGE_KEY, JSON.stringify({ language: 'Türkçe' }));
    expect(await new LocalPreferencesRepository(() => storage).getLanguage()).toBeUndefined();
    await expect(repo.setLanguage('Türkçe')).rejects.toThrow();
  });
});
