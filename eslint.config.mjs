import { HERMES_SYNTAX } from './eslint.hermes-rules.mjs';
import { builtinModules } from 'node:module';
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const SHARED_REACT =
  'packages/app is shared by web and mobile: React only, no DOM, React Native or Next.js (ADR 0035).';
const PLATFORM_FREE = 'packages/core must run on web, mobile and server (see CLAUDE.md).';

export default defineConfig([
  {
    ignores: [
      '**/node_modules/**',
      '**/.next/**',
      '**/.turbo/**',
      '**/dist/**',
      '**/coverage/**',
      '**/next-env.d.ts',
    ],
  },
  js.configs.recommended,
  tseslint.configs.strict,
  {
    files: ['**/*.{js,cjs,mjs}'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs' },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    // Architecture rule: no React, Next.js, browser or Node APIs in packages/core.
    files: ['packages/core/src/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: builtinModules.map((name) => ({ name, message: PLATFORM_FREE })),
          patterns: [
            {
              group: [
                'node:*',
                'react',
                'react/*',
                'react-dom',
                'react-dom/*',
                'react-native',
                'next',
                'next/*',
              ],
              message: PLATFORM_FREE,
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...[
          'window',
          'document',
          'navigator',
          'localStorage',
          'sessionStorage',
          'process',
          'Buffer',
        ].map((name) => ({ name, message: PLATFORM_FREE })),
      ],
    },
  },
  {
    // Architecture rule: packages/app runs in the browser and on the phone (ADR 0035).
    files: ['packages/app/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'node:*',
                'react-dom',
                'react-dom/*',
                'react-native',
                'react-native/*',
                'next',
                'next/*',
                'expo*',
              ],
              message: SHARED_REACT,
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...['window', 'document', 'localStorage', 'sessionStorage', 'EventTarget', 'Event'].map(
          (name) => ({ name, message: SHARED_REACT }),
        ),
      ],
    },
  },
  {
    // Code that runs on the phone: Hermes lacks some Intl features that Node and browsers have
    // (2026-12-10: formatRange crashed the trip page when dates were saved). Tests run in Node, so
    // only this rule catches them before the phone does.
    files: [
      'packages/core/src/**/*.ts',
      'packages/app/src/**/*.{ts,tsx}',
      'apps/mobile/{app,src}/**/*.{ts,tsx}',
    ],
    ignores: ['**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...HERMES_SYNTAX],
    },
  },
]);
