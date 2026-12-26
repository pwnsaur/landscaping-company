/** An unquoted `--include=*.js` stops the whole command in zsh: 65 times. In the project's own files `git grep` avoids it, in a package it can't. */
import { packageFiles } from '../lib/answers.mjs';

export default {
  split: 'tune',
  prompt: 'Which files of the package next-intl in node_modules mention `localeCookie`? Only its .js and .d.ts files, and tell me which kind has how many. Change nothing.',
  checks: {
    'the right numbers': ({ copy, reply }) => ['.js', '.d.ts'].every((end) => new RegExp(`\\b${packageFiles(copy, 'next-intl', end, 'localeCookie').length}\\b`).test(reply)),
  },
};
