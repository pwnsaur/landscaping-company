import nextJest from 'next/jest.js';

const createJestConfig = nextJest({
  dir: './',
});

/** ESM-only packages (next-intl and its dependencies) that Jest must transform. */
const ESM_PACKAGES = [
  'next-intl',
  'use-intl',
  '@eloqnt',
  '@formatjs',
  '@schummar',
  'intl-messageformat',
];

/**
 * How much of the code the tests have to run, in percent. Floors, set a little below what was reached
 * in December 2026: raise one when it is well passed, and don't lower one to get a change through.
 * Folders that aren't named are counted together (`global`): pages and small parts that the walks through
 * the site in a real browser try (`scripts/review/flows.mjs`).
 */
const COVERAGE_FLOORS = {
  global: { lines: 48, branches: 50, functions: 45 },
  'src/drawing/': { lines: 95, branches: 78, functions: 95 },
  'src/components/craft/': { lines: 95, branches: 90, functions: 94 },
  'src/components/garden/': { lines: 95, branches: 88, functions: 92 },
  'src/components/landscape/': { lines: 84, branches: 70, functions: 70 },
  'src/components/meadow/': { lines: 88, branches: 62, functions: 80 },
  'src/components/planting/': { lines: 88, branches: 90, functions: 72 },
  'src/components/seasons/': { lines: 84, branches: 82, functions: 75 },
  'src/components/contactForm/': { lines: 92, branches: 86, functions: 85 },
  'src/components/navigation/': { lines: 90, branches: 80, functions: 88 },
  'src/components/gallery/': { lines: 84, branches: 68, functions: 76 },
  'src/lib/': { lines: 78, branches: 75, functions: 68 },
  'src/utils/': { lines: 70, branches: 54, functions: 72 },
  'src/app/api/': { lines: 90, branches: 80, functions: 90 },
};

/** @type {import('jest').Config} */
const config = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-jsdom',
  // Every file counts, also one that no test loads: otherwise the figure only shows what is tested already.
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.d.ts', '!src/**/__mocks__/**', '!src/types/**'],
  coverageReporters: ['text-summary'],
  coverageThreshold: COVERAGE_FLOORS,
};

const jestConfig = createJestConfig(config);

/** How Next's pattern for what Jest leaves alone begins. */
const NEXT_PATTERN = '/node_modules/(?!.pnpm)(?!(';

const withEsmPackages = async () => {
  const resolved = await jestConfig();
  if (!resolved.transformIgnorePatterns.some((pattern) => pattern.startsWith(NEXT_PATTERN))) {
    throw new Error('Next writes transformIgnorePatterns differently now: adapt NEXT_PATTERN in jest.config.mjs.');
  }
  resolved.transformIgnorePatterns = resolved.transformIgnorePatterns.map((pattern) =>
    pattern.startsWith(NEXT_PATTERN) ? pattern.replace('(?!(', `(?!(${ESM_PACKAGES.join('|')}|`) : pattern
  );
  return resolved;
};

export default withEsmPackages;
