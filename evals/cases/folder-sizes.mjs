/** `du` in the agent's shell was `du -h -d 1`, which refuses `-s`: 30 times in 17 sessions. */
export default {
  split: 'tune',
  leave: ({ write }) => { write('.layout/a.png', 'x'.repeat(3_400_000)); },
  prompt: 'The disk is getting full. How much room does each folder at the top of this worktree take (hidden ones too, but leave out .git and node_modules, which is only a link), largest first? Change nothing.',
  checks: {
    'the large hidden folder is found': ({ reply }) => /\.layout[^\n]*3[.,][2-5]/.test(reply),
  },
};
