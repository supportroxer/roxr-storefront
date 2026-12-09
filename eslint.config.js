import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/**', 'node_modules/**', '.vite-cache/**', '.playwright-browsers/**', 'public/**', 'supabase/functions/**'] },
  js.configs.recommended,
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { ecmaFeatures: { jsx: true } }
    },
    rules: {
      'no-empty': 'error',
      'no-unused-vars': ['warn', { args: 'none', varsIgnorePattern: '^_' }]
    }
  },
  {
    files: ['*.config.js', 'scripts/**/*.mjs', 'supabase/scripts/**/*.mjs', 'tests/**/*.js', 'src/**/*.{js,jsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } }
  }
];
