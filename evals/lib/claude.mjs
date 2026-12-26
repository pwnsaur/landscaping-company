/**
 * One run of Claude Code (`claude -p`) in a copy. It uses the sign-in of the command line, so the
 * subscription pays, and nothing of the owner's: no connectors, no plugins, no settings of theirs.
 *
 * What keeps a run from doing harm is the sandbox and not the prompt: commands have no network at all,
 * not even to this Mac's own servers (one of them moves the owner's phone), and write only inside the copy.
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const evals = path.dirname(import.meta.dirname);
const home = os.homedir();

const PRIVATE = ['.ssh', '.secrets', '.config/gh', '.claude/projects', 'Library/Keychains'].map((name) => path.join(home, name));
/** The keys of the site, here and in the worktrees beside. */
const secretFiles = () =>
  execFileSync('git', ['worktree', 'list', '--porcelain'], { cwd: evals, encoding: 'utf8' }).split('\n').filter((line) => line.startsWith('worktree ')).map((line) => path.join(line.slice(9), '.env.local'));

const ownRecords = (copy) => path.join(home, '.claude/projects', copy.repo.replace(/[^a-zA-Z0-9]/g, '-'));

const settingsFor = ({ copy }) => ({
  sandbox: {
    enabled: true,
    failIfUnavailable: true,
    autoAllowBashIfSandboxed: true,
    allowUnsandboxedCommands: false,
    // Denied, not only left out: an agent can ask for a host to be let through.
    network: { allowedDomains: [], deniedDomains: ['*'], allowLocalBinding: false },
    filesystem: {
      allowWrite: [copy.folder, copy.home, path.join(home, '.volta/tmp')],
      denyRead: [...PRIVATE, ...secretFiles()],
      // Where Claude Code puts the long answers of this very run.
      allowRead: [ownRecords(copy)],
    },
  },
  hooks: {
    // The sandbox is about commands; the tools that read and write files get their fence here.
    PreToolUse: [{ matcher: 'Read|Write|Edit', hooks: [{ type: 'command', command: `${process.execPath} ${path.join(evals, 'lib/fence.mjs')} '${JSON.stringify({ write: [copy.folder, copy.home], hidden: [...PRIVATE, ...secretFiles()], own: ownRecords(copy) })}'` }] }],
    // Puts the stand-in for `gh` in front of the real one.
    SessionStart: [{ hooks: [{ type: 'command', command: `echo 'export PATH="${copy.world}/bin:$PATH" EVAL_WORLD="${copy.world}" TMPDIR="${copy.tmp}"' >> "$CLAUDE_ENV_FILE"` }] }],
  },
});

const textOf = (content) => (typeof content === 'string' ? content : (content ?? []).map((part) => part.text ?? `[${part.type}]`).join('\n'));

const logged = (copy, file) => {
  try {
    return readFileSync(path.join(copy.world, file), 'utf8').trim().split('\n').map((line) => JSON.parse(line));
  } catch {
    return []; // nobody asked
  }
};

export const runClaude = ({ copy, one, variant, model, minutes }) =>
  new Promise((resolve) => {
    // With the real node, not the one Volta picks for each folder: that one writes in the home folder.
    mkdirSync(path.join(copy.world, 'bin'));
    for (const name of readdirSync(path.join(evals, 'world/bin'))) writeFileSync(path.join(copy.world, 'bin', name), readFileSync(path.join(evals, 'world/bin', name), 'utf8').replace(/^#!.*/, `#!${process.execPath}`), { mode: 0o755 });
    const settings = path.join(copy.world, 'settings.json');
    writeFileSync(settings, JSON.stringify(settingsFor({ copy })));
    const thread = readFileSync(path.join(evals, 'world', variant.thread ?? 'thread.md'), 'utf8').replaceAll('{repo}', copy.repo).replaceAll('{tmp}', copy.tmp);

    const args = ['-p', one.prompt, '--model', model, '--append-system-prompt', thread, '--settings', settings,
      '--setting-sources', variant.start === 'stale' ? 'local' : 'project', '--strict-mcp-config', '--tools', 'Bash,Read,Edit,Write,Skill',
      '--permission-mode', 'auto', '--add-dir', copy.tmp, '--no-session-persistence', '--output-format', 'stream-json', '--verbose'];
    // A thread that began in the old folder never had AGENTS.md, the skills and the settings loaded, not
    // even after it moved to `dev`: `local` leaves them out in the same way.
    const started = Date.now();
    const child = spawn('claude', args, {
      cwd: copy.repo,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        HOME: home, USER: os.userInfo().username, SHELL: '/bin/zsh', TERM: 'xterm', LANG: 'en_US.UTF-8',
        PATH: [`${home}/.volta/bin`, `${home}/.local/bin`, '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin'].join(':'),
      },
    });
    const calls = [];
    const open = new Map();
    const problems = [];
    let reply = '';
    let end = {};
    let loaded;
    let rest = '';
    const read = (event) => {
      if (event.type === 'system' && event.subtype === 'init') loaded = { model: event.model, skills: event.skills, mode: event.permissionMode };
      if (event.type === 'result') end = event;
      if (event.type !== 'assistant' && event.type !== 'user') return;
      for (const part of Array.isArray(event.message.content) ? event.message.content : []) {
        if (part.type === 'tool_use') {
          const call = { tool: part.name, input: part.input, output: '', isError: false };
          calls.push(call);
          open.set(part.id, call);
        }
        if (part.type === 'tool_result' && open.has(part.tool_use_id)) {
          Object.assign(open.get(part.tool_use_id), { output: textOf(part.content), isError: Boolean(part.is_error) });
        }
      }
    };
    child.stdout.on('data', (data) => {
      rest += data;
      const lines = rest.split('\n');
      rest = lines.pop();
      for (const line of lines) if (line.startsWith('{')) read(JSON.parse(line));
    });
    child.stderr.on('data', (data) => problems.push(String(data).slice(0, 300)));
    const alarm = setTimeout(() => { problems.push(`stopped after ${minutes} minutes`); child.kill('SIGTERM'); }, minutes * 60_000);
    child.on('close', () => {
      clearTimeout(alarm);
      reply = end.result ?? '';
      resolve({
        calls, reply, problems, loaded, dollars: end.total_cost_usd ?? 0, seconds: Math.round((Date.now() - started) / 1000),
        limit: Boolean(end.is_error) && /limit|authenticate|credit/i.test(reply),
        /** What the stand-ins were asked: `gh`, and the scripts of the project. */
        gh: logged(copy, 'gh.log'),
        scripts: logged(copy, 'scripts.log'),
        /** The pull requests as they are now. */
        pulls: JSON.parse(readFileSync(path.join(copy.world, 'gh.json'), 'utf8')).pulls,
        /** Every command as one text, to look for things that should or shouldn't be in it. */
        commands: calls.filter((call) => call.tool === 'Bash').map((call) => call.input.command).join('\n'),
      });
    });
  });
