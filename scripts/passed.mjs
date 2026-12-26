/**
 * Remembers on which files the tests have passed, so that a commit doesn't run the same tests on the
 * same files a second time. `npm test` and `npm run check` go through it (`package.json`).
 *
 *   node scripts/passed.mjs test    runs Jest with whatever follows. In a commit, where nothing follows,
 *                                   it doesn't if all tests have already passed on exactly these files
 *   node scripts/passed.mjs begin   before `npm run check`: which files it is about to look at
 *   node scripts/passed.mjs end     after it, and only if it passed: remembers them, if none has changed
 *
 * One changed letter in the code, another version of Node or of a package, or another day (some of the
 * site goes by the season) and the tests run. Only documents (`*.md`, `docs/`) don't count: no test
 * reads them. GitHub knows nothing of this and always runs everything.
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
    return { passed: [], ...JSON.parse(readFileSync(MEMORY, 'utf8')) };
  } catch {
    return { passed: [] };
  }
};
const remember = (what) => {
  mkdirSync(path.dirname(MEMORY), { recursive: true });
  writeFileSync(MEMORY, JSON.stringify({ ...recall(), ...what }));
};
const havePassed = (files) => remember({ passed: [...new Set([files, ...recall().passed])].slice(0, MOST) });

/**
 * Git says so to its hooks. It is asked here and not in the hook, because a worktree uses the hooks of
 * the main folder, whatever branch that is on.
 */
const isInCommit = Boolean(process.env.GIT_INDEX_FILE);

process.chdir(path.join(import.meta.dirname, '..'));
const [step, ...forJest] = process.argv.slice(2);
const files = fingerprint();

if (step === 'begin') {
  // `npm` is the parent of both `begin` and `end`: so two checks at once can't be taken for one.
  remember({ begun: { files, by: process.ppid } });
} else if (step === 'end') {
  const { begun } = recall();
  if (begun?.files === files && begun.by === process.ppid) havePassed(files);
} else if (step === 'test') {
  const isAll = !forJest.length;
  if (isInCommit && isAll && recall().passed.includes(files)) {
    console.log('The tests have already passed on exactly these files.');
  } else {
    const { status } = spawnSync('jest', forJest, { stdio: 'inherit' });
    if (status === 0 && isAll && fingerprint() === files) havePassed(files);
    process.exitCode = status ?? 1;
  }
} else {
  throw new Error('Say what to do: test, begin or end.');
}
