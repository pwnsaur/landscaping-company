/**
 * Weighs every kind of page after `next build`, the way it is sent (compressed), and fails when one
 * is over its limit. Run with `npm run weigh`. A limit is there to be noticed: raise it only for
 * something that is worth the wait to a visitor on a slow phone.
 */
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMIT_KB = { page: 60, script: 208 };

const APP = '.next/server/app';
const kb = (bytes) => bytes / 1024;
const weights = new Map();

const weigh = (file) => {
  if (!weights.has(file)) weights.set(file, gzipSync(fs.readFileSync(file)).length);
  return weights.get(file);
};

/** One of each kind in Russian, whose letters weigh the most. */
const pages = () => {
  const first = (folder) => {
    const name = fs.readdirSync(path.join(APP, 'ru', folder)).filter((file) => file.endsWith('.html')).sort()[0];
    return name ? [`ru/${folder}/${name}`] : [];
  };
  return ['ru.html', ...['services', 'projects', 'about', 'contacts'].map((name) => `ru/${name}.html`), ...first('projects'), ...first('services')];
};

let isOver = false;
const rows = pages().map((page) => {
  const file = path.join(APP, page);
  const html = fs.readFileSync(file, 'utf8');
  const scripts = [...html.matchAll(/<script[^>]*\ssrc="\/_next\/([^"?]+)[^>]*>/g)]
    // Only for browsers older than the site supports.
    .filter(([tag]) => !/nomodule/i.test(tag))
    .map(([, src]) => path.join('.next', decodeURIComponent(src)));
  const row = {
    page: `/${page.replace('.html', '')}`,
    'page KB': +kb(weigh(file)).toFixed(1),
    'script KB': +kb([...new Set(scripts)].reduce((sum, script) => sum + weigh(script), 0)).toFixed(1),
  };
  if (row['page KB'] > LIMIT_KB.page || row['script KB'] > LIMIT_KB.script) isOver = true;
  return row;
});

console.table(rows);
if (isOver) {
  console.error(`Over the limit: ${LIMIT_KB.page} KB for a page, ${LIMIT_KB.script} KB for its script.`);
  process.exitCode = 1;
}
