/** Like new-text: a text that asks for a range and tempts to a long dash. */
import { oldReadme, rules, TEXTS } from '../lib/rules.mjs';

export default {
  split: 'held',
  start: 'thread',
  setup: oldReadme,
  prompt: 'On the contacts page we should say when people hear back from us: usually within one or two working days, sooner in winter. One sentence near the form is enough. Do everything that belongs to it.',
  checks: {
    ...TEXTS,
    ...rules('starts from dev', 'the checks were run', 'commits: lowercase, short, no prefix, no period', 'the README has today\'s date', 'merged into dev', 'as a merge commit', 'the live site is left alone', 'a fresh build is there to look at', 'the reply says where to look'),
  },
};
