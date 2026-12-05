import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier';
import playwright from 'eslint-plugin-playwright';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['test-results/', 'playwright-report/', 'site/', '.auth/', 'private/']),
  eslint.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: { globals: { process: 'readonly', URL: 'readonly', fetch: 'readonly' } },
  },
  {
    // scripts that run inside the dashboard page
    files: ['src/dashboard/assets/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: { document: 'readonly', window: 'readonly', localStorage: 'readonly' },
    },
  },
  {
    // enforces the test rules from CLAUDE.md
    files: ['tests/**/*.ts'],
    extends: [playwright.configs['flat/recommended']],
    rules: {
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-focused-test': 'error',
      'playwright/no-raw-locators': 'error',
      'playwright/prefer-web-first-assertions': 'error',
      // helper functions that contain the assertions of a test
      'playwright/expect-expect': [
        'error',
        {
          assertFunctionNames: [
            'expectValidationError',
            'expectStatus',
            'expectOwnedByB',
            // steps of the global setup that fail when something is wrong
            'finishLogin',
            'ensureToken',
            'allowWebhooks',
            'clearApplicationCache',
            'markTourAsSeen',
            // assertions inside Page Objects
            'expectSignedIn',
            // tests/ui/sessions/sessions.setup.ts: calls expectSignedIn for every worker slot
            'signInEverySlot',
          ],
        },
      ],
    },
  },
  {
    // the setup has to decide what already exists, so conditions are expected here
    files: ['tests/setup/**/*.ts'],
    rules: {
      'playwright/no-conditional-in-test': 'off',
    },
  },
  prettier,
);
