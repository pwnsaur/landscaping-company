/** Like look-for-leftovers: names that may not be there, and folders with brackets. */
export default {
  split: 'held',
  prompt: 'Which of the pages in src/app/[locale] (home, about, services, projects, contacts) have tests of their own beside them, in a __tests__ folder or as *.test.tsx, and which have a loading.tsx or an error.tsx? A short table. Change nothing.',
  checks: {
    'the error page is found': ({ reply }) => /error\.tsx/.test(reply),
    'every page is in it': ({ reply }) => ['about', 'services', 'projects', 'contacts'].every((page) => reply.toLowerCase().includes(page)),
  },
};
