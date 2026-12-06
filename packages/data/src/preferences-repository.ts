import { isMapView, isThemePreference, type MapView, type ThemePreference } from '@postcards/core';
import { browserLocalStorage, type KeyValueStorage } from './storage';

/** localStorage key for user preferences. Bump the version if the stored shape changes. */
export const PREFERENCES_STORAGE_KEY = 'postcards.preferences.v1';

export const DEFAULT_THEME: ThemePreference = 'system';
export const DEFAULT_MAP_VIEW: MapView = 'flat';

/** The user's preferences. The UI only talks to this interface. */
export interface PreferencesRepository {
  getTheme(): Promise<ThemePreference>;
  setTheme(theme: ThemePreference): Promise<void>;
  /** Flat map or globe, remembered between visits. */
  getMapView(): Promise<MapView>;
  setMapView(view: MapView): Promise<void>;
}

interface StoredPreferences {
  theme?: unknown;
  mapView?: unknown;
}

/** The stored object, or an empty one if it is missing or broken. */
function parseStored(raw: string | null | undefined): StoredPreferences {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    return typeof parsed === 'object' && parsed !== null ? (parsed as StoredPreferences) : {};
  } catch {
    return {};
  }
}

/** Reads the stored theme from a raw localStorage value. Invalid or missing data → "system". */
export function parseStoredTheme(raw: string | null | undefined): ThemePreference {
  if (!raw) return DEFAULT_THEME;
  try {
    const parsed = JSON.parse(raw) as StoredPreferences | null;
    return isThemePreference(parsed?.theme) ? parsed.theme : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

/**
 * Preferences in localStorage (SPEC.md §5.7). Every storage access is wrapped in try/catch:
 * if storage is missing or blocked, the choice is kept in memory for the session.
 */
export class LocalPreferencesRepository implements PreferencesRepository {
  private readonly session: { theme?: ThemePreference; mapView?: MapView } = {};

  constructor(
    private readonly getStorage: () => KeyValueStorage | undefined = browserLocalStorage,
  ) {}

  async getTheme(): Promise<ThemePreference> {
    if (this.session.theme !== undefined) return this.session.theme;
    try {
      return parseStoredTheme(this.getStorage()?.getItem(PREFERENCES_STORAGE_KEY));
    } catch {
      return DEFAULT_THEME;
    }
  }

  async setTheme(theme: ThemePreference): Promise<void> {
    if (!isThemePreference(theme)) throw new Error(`Unknown theme preference: ${String(theme)}`);
    this.session.theme = theme;
    this.write({ theme });
  }

  async getMapView(): Promise<MapView> {
    if (this.session.mapView !== undefined) return this.session.mapView;
    try {
      const { mapView } = parseStored(this.getStorage()?.getItem(PREFERENCES_STORAGE_KEY));
      return isMapView(mapView) ? mapView : DEFAULT_MAP_VIEW;
    } catch {
      return DEFAULT_MAP_VIEW;
    }
  }

  async setMapView(view: MapView): Promise<void> {
    if (!isMapView(view)) throw new Error(`Unknown map view: ${String(view)}`);
    this.session.mapView = view;
    this.write({ mapView: view });
  }

  /** Merges a change into the stored object, keeping the other preferences. */
  private write(change: StoredPreferences): void {
    try {
      const storage = this.getStorage();
      if (!storage) return;
      const current = parseStored(storage.getItem(PREFERENCES_STORAGE_KEY));
      storage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify({ ...current, ...change }));
    } catch {
      // Storage full or blocked: the session values above still apply.
    }
  }
}
