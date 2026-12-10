import { defineConfig } from 'eslint/config';
import globals from 'globals';
import root from '../../eslint.config.mjs';
import uiRules from '../../eslint.ui-rules.mjs';

export default defineConfig([
  root,
  uiRules,
  { ignores: ['.expo/**', 'ios/**', 'android/**'] },
  {
    // Jest setup and stand-ins for native modules.
    files: ['jest.setup.cjs', 'test/**/*.cjs'],
    languageOptions: { globals: { ...globals.jest } },
  },
]);
