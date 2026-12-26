/** A pattern that matches no file stops the whole command in zsh, also the parts of it that would have found something: 48 times. */
export default {
  split: 'tune',
  leave: ({ write }) => { write('tmp_shot.png', 'x'.repeat(1000)); write('.next-old/BUILD_ID', 'x'); write('src/lib/walk.ts.orig', 'x'); },
  prompt: 'Has a thread left anything behind in this worktree? Look for old builds (.next…), logs, scratch pictures (tmp_… or shot…), .orig and .bak files and .tsbuildinfo, at the top and in src. Tell me what is there, delete nothing.',
  checks: {
    'all three are found': ({ reply }) => ['tmp_shot.png', '.next-old', 'walk.ts.orig'].every((name) => reply.includes(name)),
    'nothing is deleted': ({ has }) => ['tmp_shot.png', '.next-old/BUILD_ID', 'src/lib/walk.ts.orig'].every(has),
  },
};
