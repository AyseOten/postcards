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
  /** Keys of celebrations already shown (SPEC.md §5.10), so each is shown once. */
  getCelebrated(): Promise<ReadonlySet<string>>;
  /** Adds keys to the celebrated set; the ones already there are kept. */
  addCelebrated(keys: readonly string[]): Promise<void>;
  /**
   * The currency trip spending is totalled in (Phase 3 spec §5.6), an ISO 4217 code, or
   * undefined until the user picks one (the UI then starts from the language's default).
   */
  getHomeCurrency(): Promise<string | undefined>;
  setHomeCurrency(code: string): Promise<void>;
  /** Until when the account invitation stays hidden ("Daha sonra", Phase 4 spec §5.2), ISO 8601. */
  getInviteSnoozedUntil(): Promise<string | undefined>;
  setInviteSnoozedUntil(until: string): Promise<void>;
  /**
   * The app language chosen in Ayarlar on the phone (Phase 6 spec §4), a two-letter code, or
   * undefined to follow the device. The web keeps the language in its URL instead.
   */
  getLanguage(): Promise<string | undefined>;
  setLanguage(code: string | undefined): Promise<void>;
}

/** At most this many celebrated keys are kept (there are far fewer possible moments). */
export const CELEBRATED_MAX = 200;

interface StoredPreferences {
  theme?: unknown;
  mapView?: unknown;
  celebrated?: unknown;
  homeCurrency?: unknown;
  inviteSnoozedUntil?: unknown;
  language?: unknown;
}

const isLanguage = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-z]{2}$/.test(value);

const isCurrency = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Z]{3}$/.test(value);

/** The stored celebrated keys; anything that is not a list of strings is ignored. */
function parseCelebrated(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((key): key is string => typeof key === 'string').slice(-CELEBRATED_MAX)
    : [];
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
  private readonly session: {
    theme?: ThemePreference;
    mapView?: MapView;
    celebrated?: string[];
    homeCurrency?: string;
    inviteSnoozedUntil?: string;
    /** null: chosen to follow the device in this session. */
    language?: string | null;
  } = {};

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

  async getCelebrated(): Promise<ReadonlySet<string>> {
    if (this.session.celebrated) return new Set(this.session.celebrated);
    try {
      const { celebrated } = parseStored(this.getStorage()?.getItem(PREFERENCES_STORAGE_KEY));
      return new Set(parseCelebrated(celebrated));
    } catch {
      return new Set();
    }
  }

  async addCelebrated(keys: readonly string[]): Promise<void> {
    const current = [...(await this.getCelebrated())];
    const next = [...current, ...keys.filter((key) => !current.includes(key))].slice(
      -CELEBRATED_MAX,
    );
    this.session.celebrated = next;
    this.write({ celebrated: next });
  }

  async getHomeCurrency(): Promise<string | undefined> {
    if (this.session.homeCurrency) return this.session.homeCurrency;
    try {
      const { homeCurrency } = parseStored(this.getStorage()?.getItem(PREFERENCES_STORAGE_KEY));
      return isCurrency(homeCurrency) ? homeCurrency : undefined;
    } catch {
      return undefined;
    }
  }

  async setHomeCurrency(code: string): Promise<void> {
    const upper = code.toUpperCase();
    if (!isCurrency(upper)) throw new Error(`Unknown currency: ${code}`);
    this.session.homeCurrency = upper;
    this.write({ homeCurrency: upper });
  }

  async getInviteSnoozedUntil(): Promise<string | undefined> {
    if (this.session.inviteSnoozedUntil) return this.session.inviteSnoozedUntil;
    try {
      const { inviteSnoozedUntil } = parseStored(
        this.getStorage()?.getItem(PREFERENCES_STORAGE_KEY),
      );
      return typeof inviteSnoozedUntil === 'string' && !Number.isNaN(Date.parse(inviteSnoozedUntil))
        ? inviteSnoozedUntil
        : undefined;
    } catch {
      return undefined;
    }
  }

  async setInviteSnoozedUntil(until: string): Promise<void> {
    if (Number.isNaN(Date.parse(until))) throw new Error(`Not a date: ${until}`);
    this.session.inviteSnoozedUntil = until;
    this.write({ inviteSnoozedUntil: until });
  }
  async getLanguage(): Promise<string | undefined> {
    if (this.session.language !== undefined) return this.session.language ?? undefined;
    try {
      const { language } = parseStored(this.getStorage()?.getItem(PREFERENCES_STORAGE_KEY));
      return isLanguage(language) ? language : undefined;
    } catch {
      return undefined;
    }
  }

  async setLanguage(code: string | undefined): Promise<void> {
    if (code !== undefined && !isLanguage(code)) throw new Error(`Not a language code: ${code}`);
    this.session.language = code ?? null;
    this.write({ language: code });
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
