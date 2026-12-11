/**
 * Reanimated for Jest. Reanimated 4 starts its native module on import, which Jest cannot run
 * (and its own mock imports the real entry point). The app needs only shared values and an
 * animated style; gesture handler needs `createAnimatedComponent`. Mapped in jest.config.cjs.
 */
const { View } = require('react-native');
const { useRef } = require('react');

const useSharedValue = (initial) => useRef({ value: initial }).current;
const useAnimatedStyle = (style) => style();
const useAnimatedRef = () => useRef(null);
// No layout in tests: the pinch falls back to the platform's focal point.
const measure = () => null;
// Animations end at once in tests; their end callback runs right away.
const withTiming = (to, _config, done) => {
  done?.(true);
  return to;
};
const withSpring = withTiming;
const createAnimatedComponent = (Component) => Component;
const Animated = { View, createAnimatedComponent, call: () => undefined };

module.exports = {
  __esModule: true,
  default: Animated,
  useSharedValue,
  useAnimatedStyle,
  useAnimatedRef,
  measure,
  withTiming,
  withSpring,
  createAnimatedComponent,
  useEvent: () => () => undefined,
  useComposedEventHandler: () => () => undefined,
  useHandler: () => ({ context: {}, doDependenciesDiffer: false, useWeb: false }),
  isSharedValue: (value) => typeof value === 'object' && value !== null && 'value' in value,
};
