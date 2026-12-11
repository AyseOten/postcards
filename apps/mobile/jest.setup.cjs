// Native modules the map's gestures use, replaced for tests (Reanimated: see test/reanimated.cjs).
require('react-native-gesture-handler/jestSetup');
jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));

// No network in tests: calls to the web's /api routes fail as if offline (the app keeps saved data).
global.fetch = jest.fn(() => Promise.reject(new Error('offline in tests')));

// The phone's files, camera and pickers: an in-memory stand-in for tests.
jest.mock('expo-file-system', () => {
  const files = new Map();
  class File {
    constructor(...parts) {
      this.uri = parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/');
    }
    get exists() {
      return files.has(this.uri);
    }
    get size() {
      return files.get(this.uri)?.length ?? 0;
    }
    async copy(to) {
      files.set(to.uri, files.get(this.uri) ?? 'bytes');
    }
    delete() {
      files.delete(this.uri);
    }
    create() {
      files.set(this.uri, '');
    }
    write(text) {
      files.set(this.uri, text);
    }
    async preview() {}
  }
  class Directory {
    constructor(...parts) {
      this.uri = parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/');
    }
    get exists() {
      return true;
    }
    create() {}
    list() {
      return [...files.keys()].filter((k) => k.startsWith(`${this.uri}/`)).map((k) => new File(k));
    }
  }
  return { File, Directory, Paths: { document: { uri: 'file://documents' }, cache: { uri: 'file://cache' } }, __files: files };
});
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchCameraAsync: jest.fn(async () => ({ canceled: true, assets: null })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true, assets: null })),
}));
jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(async () => ({ canceled: true, assets: null })),
}));

// The phone's own "new event" screen: tests say it was saved.
jest.mock('expo-calendar/legacy', () => ({
  createEventInCalendarAsync: jest.fn(async () => ({ action: 'saved' })),
}));

// The brand font files (2026-12-11): nothing to draw in tests, so they count as loaded.
jest.mock('@expo-google-fonts/plus-jakarta-sans', () => ({
  PlusJakartaSans_400Regular: 1,
  PlusJakartaSans_500Medium: 1,
  PlusJakartaSans_600SemiBold: 1,
  PlusJakartaSans_700Bold: 1,
  PlusJakartaSans_800ExtraBold: 1,
}));
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));

// Material icons (2026-12-11): drawn by a font, nothing to see in tests.
jest.mock('@expo/vector-icons/MaterialIcons', () => () => null);
