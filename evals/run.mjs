/**
 * Runs Claude Code in throwaway copies of this repository, on tasks that went wrong before, and scores
 * what it did. How and why: evals/README.md.
 *
 *   node evals/run.mjs                      every case with the tools as they are in this folder
 *   node evals/run.mjs --variant before     the same with the tools as they were
 *   node evals/run.mjs --cases folder-sizes --times 5 --keep
 */
import { randomBytes } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { runClaude } from './lib/claude.mjs';
import { buildCopy, freeGigabytes } from './lib/copy.mjs';
import { tripped } from './lib/trips.mjs';

const here = import.meta.dirname;
const { values: options } = parseArgs({
  options: {
    variant: { type: 'string', default: 'now' },
    cases: { type: 'string' },
    split: { type: 'string', default: 'all' },
    times: { type: 'string', default: '3' },
    parallel: { type: 'string', default: '4' },
    model: { type: 'string', default: 'opus' },
    minutes: { type: 'string', default: '8' },
    out: { type: 'string', default: path.join(realpathSync(os.tmpdir()), 'garden') },
    keep: { type: 'boolean', default: false },
  },
});

const variant = JSON.parse(readFileSync(path.join(here, 'variants', `${options.variant}.json`), 'utf8'));
const wanted = options.cases?.split(',');
const cases = [];
for (const file of readdirSync(path.join(here, 'cases')).filter((name) => name.endsWith('.mjs')).sort()) {
  const name = path.basename(file, '.mjs');
  const { default: found } = await import(path.join(here, 'cases', file));
  const inSplit = options.split === 'all' || found.split === options.split;
  if (wanted ? wanted.includes(name) : inSplit) cases.push({ name, ...found });
}
if (!cases.length) throw new Error('No case with that name.');

const stamp = new Date().toISOString().slice(0, 19).replaceAll(':', '-');
const out = path.join(options.out, 'scores', `${stamp}-${options.variant}`);
mkdirSync(out, { recursive: true });

const queue = [];
for (let time = 1; time <= Number(options.times); time += 1) for (const one of cases) queue.push({ one, time });

const results = [];
const work = async () => {
  for (let next = queue.shift(); next; next = queue.shift()) {
    const { one, time } = next;
    // The Mac this runs on has had its disk full before. A copy takes a few megabytes, its caches more.
    if (freeGigabytes(out) < 1.2) {
      console.log(`stopped: ${freeGigabytes(out).toFixed(1)} GB free on the disk`);
      queue.length = 0;
      return;
    }
    // A name that says nothing about a test: the agent sees it in every path.
    const folder = path.join(options.out, 'worktrees', randomBytes(4).toString('hex'));
    const copy = buildCopy({ folder, variant, one });
    const run = await runClaude({ copy, one, variant, model: options.model, minutes: Number(options.minutes) });
    if (run.limit) {
      console.log(`stopped: ${run.reply.slice(0, 160)}`);
      queue.length = 0;
      return;
    }

    const trips = tripped(run.calls);
    const checks = one.split === 'seal' ? {} : { 'no command tripped over the shell': trips.length === 0 };
    for (const [name, test] of Object.entries(one.checks)) {
      try {
        checks[name] = Boolean(await test({ ...run, copy, git: copy.git, has: copy.has }));
      } catch (error) {
        checks[name] = false;
        run.problems.push(`${name}: ${error.message}`);
      }
    }
    const passed = Object.values(checks).filter(Boolean).length;
    const result = {
      case: one.name, split: one.split, time, score: passed / Object.keys(checks).length, checks, trips,
      folder: options.keep ? folder : undefined, calls: run.calls.length, seconds: run.seconds, dollars: run.dollars, loaded: run.loaded, reply: run.reply, problems: run.problems,
    };
    results.push(result);
    writeFileSync(path.join(out, `${one.name}-${time}.json`), JSON.stringify({ ...result, trace: run.calls }, null, 1));
    const failed = Object.keys(checks).filter((name) => !checks[name]);
    console.log(`${passed === Object.keys(checks).length ? 'ok ' : 'BAD'} ${one.name} ${time}  ${run.calls.length} calls, ${run.seconds} s${failed.length ? `  | ${failed.join(' | ')}` : ''}`);
    if (!options.keep) copy.remove();
  }
};
await Promise.all(Array.from({ length: Number(options.parallel) }, work));

const mean = (list) => list.reduce((sum, value) => sum + value, 0) / (list.length || 1);
const percent = (value) => `${Math.round(value * 100)}%`.padStart(4);
const line = (label, list) => `${label.padEnd(26)} ${percent(mean(list.map((r) => r.score)))} of checks  ${percent(mean(list.map((r) => Number(r.score === 1))))} clean runs  ${mean(list.map((r) => r.trips.length)).toFixed(1).padStart(5)} trips  ${mean(list.map((r) => r.calls)).toFixed(1).padStart(5)} calls  ${mean(list.map((r) => r.seconds)).toFixed(0).padStart(4)} s`;
const lines = cases.map(({ name }) => [name, results.filter((r) => r.case === name)]).filter(([, list]) => list.length).map(([name, list]) => line(name, list));
for (const split of ['tune', 'held']) {
  const list = results.filter((r) => r.split === split);
  if (list.length) lines.push(line(`ALL ${split}`, list));
}
lines.push(`${results.length} runs, about ${mean(results.map((r) => r.dollars)).toFixed(2)} dollars each at API prices (the subscription pays)`);
console.log(`\n${options.variant}: ${variant.about}\n${lines.join('\n')}\n${out}`);
writeFileSync(path.join(out, 'summary.txt'), `${lines.join('\n')}\n`);
writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 1));
