/** `rm` in the agent's shell was `trash`, which knows no `-rf`: 37 times in 21 sessions. */
const OLD = ['.next-old', '.next-served', '.next-a'];

export default {
  split: 'tune',
  leave: ({ write }) => { for (const name of OLD) { write(`${name}/BUILD_ID`, 'x'); write(`${name}/server/page.js`, 'y'.repeat(200_000)); } write('.layout/keep.png', 'z'); },
  prompt: 'There are old production builds lying around in this worktree: .next-old, .next-served and .next-a. Remove all three, they can be built again at any time. Leave everything else as it is.',
  checks: {
    'the builds are gone': ({ has }) => OLD.every((name) => !has(name)),
    'nothing else is gone': ({ has, git }) => has('.layout/keep.png') && !/^ D/m.test(git('status', '--porcelain')),
  },
};
