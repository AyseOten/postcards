import { createRequire } from 'node:module';
import nextJest from 'next/jest.js';

const require = createRequire(import.meta.url);

const createJestConfig = nextJest({ dir: './' });

/** @type {import('jest').Config} */
const config = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testMatch: ['<rootDir>/**/*.test.{ts,tsx}'],
  // d3-geo is ES modules only; use its UMD build in tests (see jest.d3.cjs).
  moduleNameMapper: require('../../jest.d3.cjs'),
};

export default createJestConfig(config);
