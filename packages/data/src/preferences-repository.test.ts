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
});
