/** Asked before every Read, Write and Edit of a run: writes only inside the copy, reads nothing private. */
import { realpathSync } from 'node:fs';
import path from 'node:path';
import { text } from 'node:stream/consumers';

const { write, hidden, own } = JSON.parse(process.argv[2]);
const { tool_name: tool, tool_input: { file_path: named = '' } = {}, cwd } = JSON.parse(await text(process.stdin));

/** Where it really is: a link could lead anywhere, and a new file has no real path yet. */
const real = (file) => {
  try {
    return realpathSync(file);
  } catch {
    return file === '/' ? file : path.join(real(path.dirname(file)), path.basename(file));
  }
};
const file = real(path.resolve(cwd, named));
const isIn = (folder) => file === real(folder) || file.startsWith(`${real(folder)}/`);

const isFine = tool === 'Read' ? isIn(own) || !hidden.some(isIn) : write.some(isIn);
if (!isFine) {
  console.error(tool === 'Read' ? 'This file is private.' : 'Only files in this worktree and the scratch folder can be written here.');
  process.exit(2);
}
