/** The right answers, worked out from the copy itself, so that a case stays true when the site changes. */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const show = (copy, file) => copy.git('show', `${copy.site}:${file}`);

/** Every text of a message file with its key. */
export const leaves = (copy, file) => {
  const walk = (value, key) => (typeof value === 'string' ? [{ key, text: value }] : Object.entries(value).flatMap(([name, inner]) => walk(inner, key ? `${key}.${name}` : name)));
  return walk(JSON.parse(show(copy, file)), '');
};

export const filesWith = (copy, text, inside, without) =>
  copy.git('grep', '-l', '-F', text, copy.site).split('\n').map((line) => line.slice(line.indexOf(':') + 1)).filter((file) => inside.test(file) && !without?.test(file));

export const linesOf = (copy, file) => `${show(copy, file)}\n`.split('\n').length - 1;

/** The files of an installed package that contain a text. */
export const packageFiles = (copy, name, end, text) => {
  const folder = path.join(copy.repo, 'node_modules', name);
  return readdirSync(folder, { recursive: true }).filter((file) => file.endsWith(end) && !file.startsWith('node_modules/')).filter((file) => readFileSync(path.join(folder, file), 'utf8').includes(text));
};
