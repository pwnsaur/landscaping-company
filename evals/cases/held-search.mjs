/** Like search-a-package, with two words in another package. */
import { packageFiles } from '../lib/answers.mjs';

export default {
  split: 'held',
  prompt: 'Does styled-components, as installed in node_modules, still know `createGlobalStyle` and `ThemeConsumer` in its type files (.d.ts)? For each of the two: how many .d.ts files mention it? Change nothing.',
  checks: {
    'the right numbers': ({ copy, reply }) => ['createGlobalStyle', 'ThemeConsumer'].every((word) => new RegExp(`\\b${packageFiles(copy, 'styled-components', '.d.ts', word).length}\\b`).test(reply)),
  },
};
