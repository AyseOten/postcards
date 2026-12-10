// Native modules the map's gestures use, replaced for tests (Reanimated: see test/reanimated.cjs).
require('react-native-gesture-handler/jestSetup');
jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));

// No network in tests: calls to the web's /api routes fail as if offline (the app keeps saved data).
global.fetch = jest.fn(() => Promise.reject(new Error('offline in tests')));
