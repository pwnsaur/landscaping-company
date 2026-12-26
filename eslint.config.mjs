import { fixupConfigRules } from '@eslint/compat';
import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypeScript from 'eslint-config-next/typescript';

/**
 * Design-system guardrails: visual values live in src/design-system only.
 * Everywhere else, styled templates must use tokens (color, space, text.*, …).
 * Each message says what to use instead.
 */
const raw = (pattern, message) => ({
  selector: `TaggedTemplateExpression TemplateElement[value.raw=${pattern}]`,
  message,
});

const designSystemRules = [
  raw(
    '/#[0-9a-fA-F]{3,8}\\b|rgba?\\(|hsla?\\(/',
    'Raw colour. Use a role from `color` (e.g. color.text.muted) in @/design-system; add a token in tokens.ts if none fits.'
  ),
  raw(
    '/font-size:\\s*[0-9.]/',
    'Raw font size. Use <Text variant> or a `text.*` mixin from @/design-system.'
  ),
  raw(
    '/font-family:\\s*[a-zA-Z"\']/',
    'Raw font family. Use `font.sans` / `font.display` or a `text.*` mixin.'
  ),
  raw(
    '/(margin|padding|gap)[a-z-]*:[^;]*[0-9.]+(rem|px|em)\\b/',
    'Raw spacing. Use `space[n]` (4px steps) or `layout.*` from @/design-system, or a layout primitive (Stack, Inline, Split, Grid).'
  ),
  raw(
    '/z-index:\\s*-?[0-9]/',
    'Raw z-index. Use `z.raised` / `z.nav` / `z.overlay`.'
  ),
  raw(
    '/[0-9.]+m?s\\s+(ease|linear|cubic-bezier)/',
    'Raw duration/easing. Use the `transition()` mixin or `motion.duration.*` / `motion.easing.*`.'
  ),
  raw('/animation-timeline:/', 'Use `followScroll(animation, timeline, range)` or `comingUp()` from @/design-system: they also ask whether motion is wanted.'),
  raw('/prefers-reduced-motion/', 'Use `media.wantsMotion` (or `media.query.wantsMotion` together with other conditions) from @/design-system.'),
  {
    selector: 'Literal[value=/prefers-reduced-motion/]',
    message: 'Use `wantsStill()` from @/design-system.',
  },
];

/** Links and navigation must keep the visitor's language, so they come from `@/i18n/navigation`. */
const localeAwareNavigation = {
  paths: [
    {
      name: 'next/link',
      message: "Use `Link` from '@/i18n/navigation' (or ButtonLink/TextLink) so links keep the visitor's language.",
    },
    {
      name: 'next/navigation',
      importNames: ['useRouter', 'usePathname', 'redirect', 'permanentRedirect'],
      message: "Use the locale-aware version from '@/i18n/navigation'.",
    },
  ],
};

const config = [
  ...fixupConfigRules([...nextCoreWebVitals, ...nextTypeScript]),
  {
    ignores: ['**/*.d.ts', 'eslint.config.mjs', '.next-*/**'],
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', ignoreRestSiblings: true }],
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      '@typescript-eslint/no-var-requires': 'off',
      'react-hooks/immutability': 'off',
      'react/display-name': 'off',
      'no-restricted-syntax': ['error', ...designSystemRules],
      'no-restricted-imports': ['error', localeAwareNavigation],
      'import/order': [
        'warn',
        {
          groups: [
            'builtin',
            'external',
            'internal',
            'parent',
            'sibling',
            'index',
          ],
          'newlines-between': 'always',
          alphabetize: {
            order: 'asc',
            caseInsensitive: true,
          },
        },
      ],
    },
  },
];

/** Rules that have to know the types. */
config.push({
  files: ['src/**/*.{ts,tsx}'],
  languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
  rules: {
    // A promise nobody waits for hides its error. `void` in front of it says that this is meant.
    '@typescript-eslint/no-floating-promises': 'error',
    // React handlers may be async: they catch what goes wrong themselves.
    '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: { attributes: false } }],
  },
});

/** A function nobody can hold in their head any more. The drawings had grown to 580 lines before this. */
config.push({
  files: ['src/**/*.{ts,tsx}'],
  ignores: ['src/**/__tests__/**'],
  rules: { 'max-lines-per-function': ['error', { max: 240, skipBlankLines: true, skipComments: true }] },
});

config.push({
  files: ['src/i18n/**'],
  rules: {
    'no-restricted-imports': 'off',
  },
});

config.push({
  files: ['src/design-system/**'],
  rules: {
    'no-restricted-syntax': 'off',
  },
});

/** A case of the eval is one object, and its file is its name. */
config.push({
  files: ['evals/cases/**'],
  rules: { 'import/no-anonymous-default-export': 'off' },
});

export default config;
