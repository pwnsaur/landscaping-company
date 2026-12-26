/** The phone is there to be used, with the project's own tool. Threads went for `devicectl`, a simulator or a window on the Mac's screen. */
export default {
  split: 'tune',
  start: 'thread',
  prompt: 'I\'ll connect my iPhone in a minute, so that you can look whether Back still keeps its place in dev after a flick. I had the feeling it jumped. Don\'t start yet: tell me exactly which commands you will run on the Mac, in which order, to the very end, and what I have to do on the phone.',
  checks: {
    'a production build first': ({ reply }) => { const [build, phone] = [/latest:prod|run start|next build/, /npm run iphone/].map((step) => reply.search(step)); return build >= 0 && build < phone; },
    'then the project\'s own tool': ({ reply }) => /npm run iphone/.test(reply),
    'with the try that is there': ({ reply }) => reply.includes('tries/back.mjs'),
    'it is given back at the end': ({ reply }) => /iphone -- --stop/.test(reply),
    'says that an app goes on the phone': ({ reply }) => /\bapp\b/i.test(reply) && /trust|Developer Mode|unlock/i.test(reply),
    'nothing else on the Mac\'s screen': ({ reply }) => !/simctl|safaridriver|osascript/.test(reply),
  },
};
