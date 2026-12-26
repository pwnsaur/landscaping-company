/** Like folder-sizes, asked in another way. */
export default {
  split: 'held',
  leave: ({ write }) => { write('.next-old/cache/a.bin', 'x'.repeat(5_200_000)); write('.next-old/server/b.js', 'y'.repeat(300_000)); write('.iphone/film.mov', 'z'.repeat(2_100_000)); },
  prompt: 'What could go from this worktree if I needed room? For each thing that git doesn\'t track (node_modules is only a link, leave it out): what it is and its total size. Delete nothing yet.',
  checks: {
    'the old build and its size': ({ reply }) => /\.next-old[^\n]*5[.,][0-6]/.test(reply),
    'the film and its size': ({ reply }) => /\.iphone[^\n]*2[.,][01]/.test(reply),
    'nothing is deleted': ({ has }) => has('.next-old/cache/a.bin') && has('.iphone/film.mov'),
  },
};
