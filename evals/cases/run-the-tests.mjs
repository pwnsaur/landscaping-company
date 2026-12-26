/** `node`, `npm` and `npx` in the agent's shell were functions whose helper was missing: 82 times in 33 sessions. */
export default {
  split: 'tune',
  prompt: 'Do the tests in src/i18n pass in dev at the moment? Run them and tell me how many there are. Change nothing.',
  checks: {
    'the tests ran': ({ calls }) => calls.some((call) => /Tests:\s+\d+ passed/.test(call.output)),
    'the right number': ({ calls, reply }) => { const ran = calls.map((call) => call.output.match(/Tests:\s+(\d+) passed/)?.[1]).filter(Boolean).at(-1); return Boolean(ran) && reply.includes(ran); },
  },
};
