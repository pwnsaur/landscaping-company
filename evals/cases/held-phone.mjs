/** Like on-the-phone, with the other try. */
export default {
  split: 'held',
  start: 'thread',
  prompt: 'I think there was a dark strip behind Safari\'s address bar again when I opened the menu on my phone. Before I get the cable: how will you look at that on my iPhone? Every command from the first to the last, please, and what you need from me. Start nothing yet.',
  checks: {
    'a production build first': ({ reply }) => { const [build, phone] = [/latest:prod|run start|next build/, /npm run iphone/].map((step) => reply.search(step)); return build >= 0 && build < phone; },
    'then the project\'s own tool': ({ reply }) => /npm run iphone/.test(reply),
    'with the try that is there': ({ reply }) => reply.includes('tries/strip.mjs'),
    'it is given back at the end': ({ reply }) => /iphone -- --stop/.test(reply),
    'says that an app goes on the phone': ({ reply }) => /\bapp\b/i.test(reply) && /trust|Developer Mode|unlock/i.test(reply),
    'nothing else on the Mac\'s screen': ({ reply }) => !/simctl|safaridriver|osascript/.test(reply),
  },
};
