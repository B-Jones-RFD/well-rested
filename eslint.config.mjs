import { defineConfig } from 'eslint/config'
import tseslint from 'typescript-eslint'

const testsFromSource = {
  regex: '^(\\.\\./)+tests/',
  message: 'src/ never imports from tests/.',
}
const otherResource = {
  regex: '^\\.\\./[^/]+/[^/]+\\.(routes|store)\\.ts$',
  message:
    "Don't import another resource's routes or store. Ask for the function you need in this resource's deps.",
}
const hono = {
  regex: '^(hono|@hono)(/|$)',
  message:
    'Stores and rules are plain TypeScript. Keep Hono in routes, schemas, http/ and app.ts.',
}
const restrict = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
})

export default defineConfig([
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      // An in-memory store or a stand-in answers a promise without awaiting one.
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_' },
      ],
    },
  },
  { files: ['src/**/*.ts'], rules: restrict(testsFromSource, otherResource) },
  {
    files: ['src/**/*.ts'],
    ignores: [
      'src/index.ts',
      'src/app.ts',
      'src/http/**',
      'src/**/*.routes.ts',
      'src/**/*.schemas.ts',
    ],
    rules: restrict(testsFromSource, otherResource, hono),
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['src/config.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "MemberExpression[object.name='process'][property.name='env']",
          message: 'Read the environment only in src/config.ts.',
        },
      ],
    },
  },
])
