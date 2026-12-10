// Native modules the map's gestures use, replaced for tests (Reanimated: see test/reanimated.cjs).
require('react-native-gesture-handler/jestSetup');
jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));
