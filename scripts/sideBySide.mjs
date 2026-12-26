/**
 * Runs commands that don't need each other at the same time. What each of them says comes in one piece
 * when it is done, and all of them are heard out, so one look shows everything there is to fix.
 *
 *   node scripts/sideBySide.mjs 'tsc --noEmit' 'eslint .'     (in package.json, which finds the commands)
 *
 * Fails when one of them does.
 */
import { spawn } from 'node:child_process';
import { performance } from 'node:perf_hooks';

/** They write to us and not to the terminal, so they would leave the colours out. */
const env = process.stdout.isTTY ? { ...process.env, FORCE_COLOR: '1' } : process.env;

const run = (command) =>
  new Promise((resolve) => {
    const began = performance.now();
    const said = [];
    const child = spawn(command, { shell: true, env, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', (part) => said.push(part));
    child.stderr.on('data', (part) => said.push(part));
    // `code` is empty when something stopped the command from outside.
    child.on('close', (code) => {
      console.log(`\n${code === 0 ? '✓' : '✗'} ${command} (${((performance.now() - began) / 1000).toFixed(1)} s)`);
      process.stdout.write(Buffer.concat(said));
      resolve(code === 0);
    });
  });

const wentWell = await Promise.all(process.argv.slice(2).map(run));
if (!wentWell.length || wentWell.includes(false)) process.exitCode = 1;
