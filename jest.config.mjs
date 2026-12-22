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

/** @type {import('jest').Config} */
const config = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-jsdom',
};

const jestConfig = createJestConfig(config);

const withEsmPackages = async () => {
  const resolved = await jestConfig();
  resolved.transformIgnorePatterns = resolved.transformIgnorePatterns.map((pattern) =>
    pattern.startsWith('/node_modules/(?!.pnpm)(?!(')
      ? pattern.replace('(?!(', `(?!(${ESM_PACKAGES.join('|')}|`)
      : pattern
  );
  return resolved;
};

export default withEsmPackages;
