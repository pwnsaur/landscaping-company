/**
 * One address for whatever is being worked on: http://localhost:4040
 *
 *   npm run latest              run it here, until Ctrl+C
 *   npm run latest -- --install start it at every login (macOS); --uninstall takes that back
 *   npm run latest:prod         the same folder as a production build: http://localhost:4001
 *
 * Every Claude thread works in its own folder (git worktree) with its own dev server. This finds the
 * folder with the newest edit or commit, uses its dev server or starts one, and passes everything on
 * to it. It looks again whenever a page is loaded, never in the middle of one: reload to see the latest.
 */
import { execFile, execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import { homedir, userInfo } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const PORT = 4040;
const PROD_PORT = 4001;
/** What is served there: a copy beside `.next`, which a new build empties before it starts. */
const SERVED = '.next-served';
const START_TIMEOUT_MS = 60_000;
/** How long a server started here stays up after a newer folder took over. */
const REST_MS = 10 * 60_000;

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const git = async (folder, ...args) => (await run('git', ['--no-optional-locks', '-C', folder, ...args])).stdout;

const modifiedAt = (file) => {
  try {
    return statSync(file).mtimeMs;
  } catch {
    return 0; // deleted
  }
};

/** When somebody last did something in a folder: its last commit or its newest uncommitted edit. */
const lastWork = async (folder) => {
  const [commit, changed] = await Promise.all([
    git(folder, 'log', '-1', '--format=%ct'),
    git(folder, 'ls-files', '-z', '--modified', '--others', '--exclude-standard'),
  ]);
  const edits = changed.split('\0').filter(Boolean).map((file) => modifiedAt(path.join(folder, file)));
  return edits.reduce((latest, time) => Math.max(latest, time), Number(commit) * 1000);
};

/** The folder's own dev server, if one is running. Next.js notes it in a lock file, which a crash leaves behind. */
const runningPort = async (folder) => {
  try {
    const { pid, port } = JSON.parse(readFileSync(path.join(folder, '.next/dev/lock'), 'utf8'));
    process.kill(pid, 0);
    return (await answers(port)) ? port : undefined;
  } catch {
    return undefined;
  }
};

const answers = (port) =>
  new Promise((resolve) => {
    const socket = net.connect({ port, host: 'localhost' });
    socket.once('connect', () => resolve(true)).once('error', () => resolve(false));
    socket.once('connect', () => socket.destroy());
  });

const freePort = () =>
  new Promise((resolve, reject) => {
    const server = net.createServer().once('error', reject);
    server.listen(0, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

const allFolders = async () =>
  [...(await git(here, 'worktree', 'list', '--porcelain')).matchAll(/^worktree (.+)$/gm)].map(([, folder]) => folder);

const findLatest = async () => {
  const folders = (await allFolders())
    // Without packages or keys the site can't run there (yet).
    .filter((folder) => ['node_modules/next', '.env.local'].every((need) => existsSync(path.join(folder, need))));
  if (folders.length === 0) throw new Error('No folder has both node_modules and .env.local.');

  const candidates = await Promise.all(
    folders.map(async (folder) => ({
      folder,
      at: await lastWork(folder).catch(() => 0),
      port: await runningPort(folder),
    }))
  );
  // Between equals, one that is already running.
  return candidates.sort((a, b) => b.at - a.at || Number(Boolean(b.port)) - Number(Boolean(a.port)))[0];
};

/** Dev servers started here, by folder. Only these are ever stopped. */
const started = new Map();

const start = async (folder) => {
  const port = await freePort();
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-p', String(port), '-H', 'localhost'], {
    cwd: folder,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  const keep = (text) => (output = (output + text).slice(-2000));
  child.stdout.on('data', keep);
  child.stderr.on('data', keep);
  child.once('error', keep);
  child.once('exit', () => started.get(folder)?.child === child && started.delete(folder));
  started.set(folder, { child });

  for (const end = Date.now() + START_TIMEOUT_MS; Date.now() < end; await sleep(150)) {
    if (child.exitCode !== null || child.pid === undefined) break;
    if (await answers(port)) return port;
  }
  child.kill();
  throw new Error(`The dev server in ${folder} did not start.\n\n${output}`);
};

let current;
let choosing;

const choose = async () => {
  const latest = await findLatest();
  const port = latest.port ?? (await start(latest.folder));
  if (current?.folder !== latest.folder) {
    const branch = (await git(latest.folder, 'branch', '--show-current')).trim();
    console.log(`Showing ${branch || 'no branch'} (${latest.folder})`);
  }
  current = { folder: latest.folder, port };

  for (const [folder, server] of started) {
    clearTimeout(server.rest);
    if (folder !== current.folder) server.rest = setTimeout(() => server.child.kill(), REST_MS);
  }
  return current;
};

/** Requests that arrive together share one look around. */
const latestServer = () => (choosing ??= choose().finally(() => (choosing = undefined)));

const isPageLoad = ({ headers }) => (headers['sec-fetch-dest'] ?? 'document') === 'document';

const fail = (response, error) => {
  if (response.headersSent) return response.destroy();
  response.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' });
  response.end(`${error.message}\n`);
};

const serve = () => {
  const server = http.createServer(async (request, response) => {
    try {
      const { port } = isPageLoad(request) || !current ? await latestServer() : current;
      const { method, url, headers } = request;
      const passed = http.request({ host: 'localhost', port, method, path: url, headers }, (answer) => {
        response.writeHead(answer.statusCode, answer.rawHeaders);
        answer.pipe(response);
      });
      passed.on('error', (error) => fail(response, error));
      response.on('close', () => passed.destroy());
      request.pipe(passed);
    } catch (error) {
      fail(response, error);
    }
  });

  // Live updates while editing come over a WebSocket.
  server.on('upgrade', async (request, socket, head) => {
    socket.on('error', () => socket.destroy());
    try {
      const { port } = current ?? (await latestServer());
      const upstream = net.connect({ host: 'localhost', port }, () => {
        const lines = [];
        for (let i = 0; i < request.rawHeaders.length; i += 2) {
          lines.push(`${request.rawHeaders[i]}: ${request.rawHeaders[i + 1]}`);
        }
        upstream.write(`${request.method} ${request.url} HTTP/1.1\r\n${lines.join('\r\n')}\r\n\r\n`);
        upstream.write(head);
        upstream.pipe(socket).pipe(upstream);
      });
      upstream.on('error', () => socket.destroy());
      upstream.on('close', () => socket.destroy());
      socket.on('close', () => upstream.destroy());
    } catch {
      socket.destroy();
    }
  });

  server.once('error', (error) => {
    console.error(error.code === 'EADDRINUSE' ? `Already running: http://localhost:${PORT}` : error.message);
    process.exit(1);
  });
  // `localhost` only: nobody else on the network can open it.
  server.listen(PORT, 'localhost', () => console.log(`The latest work: http://localhost:${PORT}`));

  const stop = () => {
    for (const { child } of started.values()) child.kill();
    process.exit(0);
  };
  process.once('SIGINT', stop).once('SIGTERM', stop);
};

/** The servers of this project on a port. Any other program there is left alone. */
const serversOn = async (port) => {
  // lsof fails when it finds nothing.
  const lsof = async (...args) => (await run('lsof', args).catch(() => ({ stdout: '' }))).stdout;
  const pids = (await lsof('-t', '-nP', `-iTCP:${port}`, '-sTCP:LISTEN')).split('\n').filter(Boolean);
  const folders = await allFolders();
  for (const pid of pids) {
    const cwd = (await lsof('-a', '-p', pid, '-d', 'cwd', '-Fn')).match(/^n(.+)$/m)?.[1];
    if (!folders.includes(cwd)) throw new Error(`Port ${port} is taken by another program (process ${pid}).`);
  }
  return pids.map(Number);
};

const clearPort = async (port) => {
  for (const pid of await serversOn(port)) process.kill(pid);
  for (const end = Date.now() + 10_000; await answers(port); await sleep(100)) {
    if (Date.now() > end) throw new Error(`The old server on port ${port} did not stop.`);
  }
};

/** Builds the folder edited last and serves it the way visitors get it. Later edits need another run. */
const serveProduction = async () => {
  await serversOn(PROD_PORT); // Better to hear that the port is taken before the build than after.
  const { folder } = await findLatest();
  const branch = (await git(folder, 'branch', '--show-current')).trim();
  console.log(`Building ${branch || 'no branch'} (${folder})`);
  const next = (args, env) =>
    spawn(process.execPath, ['node_modules/next/dist/bin/next', ...args], {
      cwd: folder,
      stdio: 'inherit',
      env: { ...process.env, ...env },
    });

  // The old server stays up until the new build is known to work.
  const [code] = await once(next(['build']), 'exit');
  if (code !== 0) throw new Error('The build failed, see above.');
  const build = path.join(folder, '.next');
  const served = path.join(folder, SERVED);
  await clearPort(PROD_PORT);
  rmSync(served, { recursive: true, force: true });
  cpSync(build, served, {
    recursive: true,
    verbatimSymlinks: true,
    filter: (file) => !['cache', 'dev'].includes(path.relative(build, file)),
  });
  // A folder from before next.config.mjs knew SERVED_BUILD serves `.next` itself.
  const server = next(['start', '-p', String(PROD_PORT)], { SERVED_BUILD: SERVED });
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill());
  server.once('exit', (exitCode) => process.exit(exitCode ?? 0));
};

const LABEL = 'lv.brasika.latest';
const AGENT = path.join(homedir(), 'Library/LaunchAgents', `${LABEL}.plist`);
const LOG = path.join(homedir(), 'Library/Logs', `${LABEL}.log`);
const launchctl = (...args) => execFileSync('launchctl', args, { stdio: 'pipe' });

const uninstall = () => {
  try {
    launchctl('bootout', `gui/${userInfo().uid}/${LABEL}`);
  } catch {
    // It wasn't running.
  }
  rmSync(AGENT, { force: true });
};

const install = async () => {
  // From the main folder: the folders of threads come and go.
  const [, main] = (await git(here, 'worktree', 'list', '--porcelain')).match(/^worktree (.+)$/m);
  const script = path.join(main, 'scripts/latest.mjs');
  if (!existsSync(script)) throw new Error(`${script} is missing: update the main folder first (git pull).`);

  uninstall();
  mkdirSync(path.dirname(AGENT), { recursive: true });
  const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  writeFileSync(
    AGENT,
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array><string>${escape(process.execPath)}</string><string>${escape(script)}</string></array>
  <!-- Turbopack looks for node in the path, and a login item's own path hasn't got it: pages would never load. -->
  <key>EnvironmentVariables</key>
  <dict><key>PATH</key><string>${escape(path.dirname(process.execPath))}:/usr/bin:/bin:/usr/sbin:/sbin</string></dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><dict><key>SuccessfulExit</key><false/></dict>
  <key>ThrottleInterval</key><integer>30</integer>
  <key>StandardOutPath</key><string>${escape(LOG)}</string>
  <key>StandardErrorPath</key><string>${escape(LOG)}</string>
</dict>
</plist>
`
  );
  launchctl('bootstrap', `gui/${userInfo().uid}`, AGENT);
  console.log(`Runs from now on, also after a restart: http://localhost:${PORT}\nLog: ${LOG}`);
};

if (process.argv.includes('--install')) await install();
else if (process.argv.includes('--uninstall')) uninstall();
else if (process.argv.includes('--prod')) {
  await serveProduction().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
} else serve();
