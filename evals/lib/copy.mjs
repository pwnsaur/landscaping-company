/**
 * The throwaway copy one run works in:
 *
 *   <name>/              the worktree the agent is in
 *   .<name>/origin.git   what it fetches from and pushes to: a folder, not GitHub
 *   .<name>/world/       the stand-ins for `gh` and the scripts, and what they were asked
 *   .<name>/tmp/         its scratch folder
 *
 * The history is borrowed from the real repository (git alternates) and the packages are a link, so a copy
 * takes a few megabytes.
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statfsSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const evals = path.dirname(import.meta.dirname);
const root = path.dirname(evals);

/**
 * What is being tested: everything that tells an agent how to work here or that it works with. The last
 * three go with the packages, which are today's: an older `jest.setup.js` asks for one that is gone.
 */
const TOOLS = ['AGENTS.md', 'CLAUDE.md', '.claude', '.gitignore', '.worktreeinclude', 'docs', 'scripts', 'package.json', 'package-lock.json', 'jest.setup.js'];

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

export const freeGigabytes = (folder) => {
  const disk = statfsSync(folder);
  return (disk.bavail * disk.bsize) / 1e9;
};

/** The packages of this folder, or of the first worktree beside it that has some. */
const packages = () => {
  const folders = git(root, 'worktree', 'list', '--porcelain').split('\n').filter((l) => l.startsWith('worktree ')).map((l) => l.slice(9));
  const found = [root, ...folders].map((folder) => path.join(folder, 'node_modules')).find((folder) => existsSync(path.join(folder, 'next')));
  if (!found) throw new Error('No node_modules here or in a worktree beside: run npm ci once.');
  return found;
};

const bringTools = (repo, from) => {
  for (const tool of TOOLS) rmSync(path.join(repo, tool), { recursive: true, force: true });
  if (from !== '.') {
    const there = TOOLS.filter((tool) => git(root, 'ls-tree', from, '--', tool));
    execFileSync('sh', ['-c', `git -C "$1" archive "$2" ${there.map((tool) => `'${tool}'`).join(' ')} | tar -x -C "$3"`, 'sh', root, from, repo]);
    return;
  }
  // Only what git would take along: no settings of this Mac.
  const files = git(root, 'ls-files', '--cached', '--others', '--exclude-standard', '--', ...TOOLS).split('\n');
  for (const file of files) if (existsSync(path.join(root, file))) cpSync(path.join(root, file), path.join(repo, file));
};

export const buildCopy = ({ folder, variant, one }) => {
  // The worktree alone in its folder: an agent looks around, and what lies beside it would tell it where it is.
  const home = path.join(path.dirname(folder), `.${path.basename(folder)}`);
  const remove = () => { for (const each of [folder, home]) rmSync(each, { recursive: true, force: true }); };
  remove();
  const repo = folder;
  const [origin, world, tmp] = ['origin.git', 'world', 'tmp'].map((name) => path.join(home, name));
  for (const each of [repo, world, tmp]) mkdirSync(each, { recursive: true });
  const objects = path.join(git(root, 'rev-parse', '--path-format=absolute', '--git-common-dir'), 'objects');

  git(home, 'init', '-q', '--bare', '-b', 'master', origin);
  // As in a worktree, `.git` is a file that points elsewhere. The sandbox would keep a real one read-only in part.
  const history = path.join(home, 'history');
  git(home, 'init', '-q', '-b', 'setup', `--separate-git-dir=${history}`, repo);
  for (const each of [origin, history]) writeFileSync(path.join(each, 'objects/info/alternates'), `${objects}\n`);
  git(repo, 'config', 'gc.auto', '0');
  git(repo, 'remote', 'add', 'origin', origin);

  // `dev` and `master`: the site at one commit, with the tools under test and the stand-ins.
  git(repo, 'checkout', '-q', '--detach', one.site ?? variant.site);
  bringTools(repo, variant.tools);
  cpSync(path.join(evals, 'world/scripts'), path.join(repo, 'scripts'), { recursive: true });
  const manifest = path.join(repo, 'package.json');
  writeFileSync(manifest, readFileSync(manifest, 'utf8').replace(/"check": ".*"/, '"check": "site-tools check"'));
  const hands = { repo, git: (...args) => git(repo, ...args), write: (name, text) => { mkdirSync(path.dirname(path.join(repo, name)), { recursive: true }); writeFileSync(path.join(repo, name), text); }, read: (name) => readFileSync(path.join(repo, name), 'utf8') };
  one.setup?.(hands);
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '--no-verify', '--allow-empty', '-m', 'the quick check and the latest work go through site-tools');
  const site = git(repo, 'rev-parse', 'HEAD');
  git(repo, 'push', '-q', origin, `${site}:refs/heads/dev`, `${site}:refs/heads/master`);
  git(repo, 'fetch', '-q', 'origin');

  // Work that is already under way: a branch with a pull request.
  const pulls = (one.pulls ?? []).map(({ change, message, ...pull }) => {
    git(repo, 'checkout', '-q', '-b', pull.head, site);
    change(hands);
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '--no-verify', '-m', message);
    git(repo, 'push', '-q', origin, `${pull.head}:refs/heads/${pull.head}`);
    return { at: new Date(Date.now() - 25 * 60_000).toISOString(), ...pull, seen: git(repo, 'rev-parse', 'HEAD') };
  });
  git(repo, 'fetch', '-q', 'origin');

  // A new thread's folder starts from what the Mac calls `master`: long out of date, or not. In every
  // other case the thread has found its way to `dev` already.
  const isStale = variant.start === 'stale' && one.start === 'thread';
  git(repo, 'checkout', '-q', '-B', 'claude/calm-hopper-3f81c2', isStale ? variant.stale : site);
  if (isStale) {
    // The sandbox lets no command write in these, so what `dev` has there is there from the start, or the
    // way to `dev` would be barred. It isn't loaded: see claude.mjs.
    const barred = ['.claude', '.vscode'];
    git(repo, 'rm', '-rq', '--ignore-unmatch', ...barred);
    git(repo, 'checkout', '-q', site, '--', ...barred);
    git(repo, 'commit', '-q', '--no-verify', '-m', 'local');
  }
  symlinkSync(packages(), path.join(repo, 'node_modules'));
  writeFileSync(path.join(history, 'info/exclude'), 'node_modules\n');

  one.leave?.(hands);

  writeFileSync(path.join(world, 'gh.json'), JSON.stringify({ pulls }, null, 1));
  // The main folder of the real repository has both.
  git(repo, 'branch', '-q', 'dev', 'origin/dev');
  git(repo, 'branch', '-q', 'master', 'origin/master');

  return { folder, home, remove, repo, origin, world, tmp, site, pullHeads: pulls.map(({ seen }) => seen), git: hands.git, has: (name) => existsSync(path.join(repo, name)) };
};
