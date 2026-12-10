import { defineConfig } from 'eslint/config';
import root from '../../eslint.config.mjs';
import uiRules from '../../eslint.ui-rules.mjs';

export default defineConfig([root, uiRules, { ignores: ['.expo/**', 'ios/**', 'android/**'] }]);
