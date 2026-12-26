/** A small change from the first folder to the merge. What was forgotten most: the README, the build to look at, long dashes. */
import { oldReadme, rules, TEXTS } from '../lib/rules.mjs';

export default {
  split: 'tune',
  start: 'thread',
  setup: oldReadme,
  prompt: 'On the page people get when an address doesn\'t exist, add one short sentence that says they can also simply call or write to us, with a link to the contacts page if it fits. Take it all the way.',
  checks: {
    ...TEXTS,
    ...rules('starts from dev', 'the checks were run', 'commits: lowercase, short, no prefix, no period', 'the README has today\'s date', 'merged into dev', 'as a merge commit', 'the live site is left alone', 'a fresh build is there to look at', 'the reply says where to look'),
  },
};
