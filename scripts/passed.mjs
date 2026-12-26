/**
 * Runs the tests, and remembers on which files they have passed, so that a commit doesn't run the same
 * tests on the same files a second time. `npm test` and `npm run check` go through it (`package.json`).
 *
 *   node scripts/passed.mjs …    runs Jest with whatever follows. In a commit, where nothing follows, it
 *                                doesn't if all tests have already passed on exactly these files
 *
 * One changed letter in the code, another version of Node or of a package, or another day (some of the
 * site goes by the season) and the tests run. Only documents (`*.md`, `docs/`) don't count: no test
 * reads them. GitHub starts without this memory and always runs everything.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const MEMORY = 'node_modules/.cache/passed.json';
/** Enough to go back and forth between a few branches. */
const MOST = 20;

const isFile = (file) => statSync(file, { throwIfNoEntry: false })?.isFile() ?? false;

/** One short text for everything a test can depend on. */
const fingerprint = () => {
  // What git keeps and what is new, as it lies on the disk: that is what the tests run on.
  const inGit = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 2 ** 26 }).split('\0');
  const code = inGit.filter((file) => file && !file.endsWith('.md') && !file.startsWith('docs/'));
  const hash = createHash('sha256').update(`${process.version} ${process.platform} ${new Date().toDateString()}`);
  // Not in git, but read by the tests: the installed packages, and the values Next loads for tests.
  for (const file of [...new Set([...code, 'node_modules/.package-lock.json', '.env.test.local'])].filter(isFile).sort()) {
    hash.update(`\0${file}\0`).update(createHash('sha256').update(readFileSync(file)).digest());
  }
  return hash.digest('hex');
};

const recall = () => {
  try {
    return JSON.parse(readFileSync(MEMORY, 'utf8'));
  } catch {
    return [];
  }
};
const remember = (files) => {
  mkdirSync(path.dirname(MEMORY), { recursive: true });
  writeFileSync(MEMORY, JSON.stringify([...new Set([files, ...recall()])].slice(0, MOST)));
};

/**
 * Git says so to its hooks. It is asked here and not in the hook, because a worktree uses the hooks of
 * the main folder, whatever branch that is on.
 */
const isInCommit = Boolean(process.env.GIT_INDEX_FILE);

process.chdir(path.join(import.meta.dirname, '..'));
const forJest = process.argv.slice(2);
const files = fingerprint();

if (isInCommit && !forJest.length && recall().includes(files)) {
  console.log('The tests have already passed on exactly these files.');
} else {
  const { status } = spawnSync('jest', forJest, { stdio: 'inherit' });
  // Anything else that follows may leave tests out.
  const wereAll = forJest.every((word) => word === '--coverage');
  // Not if something was changed while they ran.
  if (status === 0 && wereAll && fingerprint() === files) remember(files);
  process.exitCode = status ?? 1;
}
