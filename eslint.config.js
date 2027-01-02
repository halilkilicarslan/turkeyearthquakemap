import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/', 'dist-test/', 'visual-diff/', 'test-results/', 'playwright-report/', '.wrangler/'] },
  js.configs.recommended,
  { rules: { eqeqeq: 'error', 'no-var': 'error', 'prefer-const': ['error', { destructuring: 'all' }] } },
  { files: ['src/**'], languageOptions: { globals: globals.browser } },
  { files: ['worker/**'], languageOptions: { globals: globals.serviceworker } },
  { files: ['scripts/**', 'tests/**', '*.config.js'], languageOptions: { globals: globals.node } },
  // These also contain functions that run in the page, where src/test-hook.js adds __test.
  {
    files: [
      'scripts/*.mjs',
      'scripts/lib/**',
      'scripts/pages/pictures.mjs',
      'scripts/x-posts/picture.mjs',
      'scripts/pages/share-pictures.mjs',
      'scripts/pages/place-pictures.mjs',
      'tests/browser/**',
    ],
    languageOptions: { globals: { ...globals.browser, __test: 'readonly' } },
  },
];
