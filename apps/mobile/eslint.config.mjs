import { defineConfig } from 'eslint/config';
import globals from 'globals';
import root from '../../eslint.config.mjs';
import { HERMES_SYNTAX } from '../../eslint.hermes-rules.mjs';
import uiRules, { BRAND_SYNTAX } from '../../eslint.ui-rules.mjs';

export default defineConfig([
  root,
  uiRules,
  { ignores: ['.expo/**', 'ios/**', 'android/**'] },
  {
    // The phone's screens: the brand rule and the Hermes rule together (one rule, so both apply).
    files: ['app/**/*.{ts,tsx}', 'src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', ...BRAND_SYNTAX, ...HERMES_SYNTAX] },
  },
  {
    // Jest setup and stand-ins for native modules.
    files: ['jest.setup.cjs', 'test/**/*.cjs'],
    languageOptions: { globals: { ...globals.jest } },
  },
]);
