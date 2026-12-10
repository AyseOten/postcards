/**
 * Stands in for expo-router's own test mocks, whose Reanimated stand-in comes out empty with
 * Reanimated 4 under pnpm. Gesture handler and worklets are set up in jest.setup.js and
 * Reanimated in test/reanimated.js; this keeps expo-router's expo-linking stand-in.
 */
jest.mock('expo-linking', () => ({
  ...jest.requireActual('expo-linking'),
  createURL: (path) => 'yourscheme://' + path,
  resolveScheme: () => 'yourscheme',
  addEventListener: () => ({ remove: () => undefined }),
}));
