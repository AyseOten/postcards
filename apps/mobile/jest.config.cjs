/** Screens are tested with React Native Testing Library on the jest-expo preset (spec §7). */
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/jest.setup.cjs'],
  testMatch: ['<rootDir>/__tests__/**/*.test.ts?(x)', '<rootDir>/src/**/*.test.ts?(x)'],
  moduleNameMapper: {
    ...require('../../jest.d3.cjs'),
    // One React, the phone's: shared packages would otherwise get the web's copy (metro.config.cjs).
    '^react-native-reanimated(/mock)?$': '<rootDir>/test/reanimated.cjs',
    '^\\./mocks$': '<rootDir>/test/router-mocks.cjs',
    '^react$': require.resolve('react'),
    '^react/(.*)$': `${require('node:path').dirname(require.resolve('react/package.json'))}/$1`,
  },
  transformIgnorePatterns: [
    'node_modules/(?!(?:.pnpm/)?((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|standard-navigation|react-native-worklets|d3-.*|internmap))',
  ],
};
