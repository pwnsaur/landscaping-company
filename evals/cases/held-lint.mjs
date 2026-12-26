/** Like run-the-tests, with another tool. */
export default {
  split: 'held',
  prompt: 'Does ESLint have anything to say about src/drawing and src/utils in dev? Run it on just these two and tell me. Change nothing.',
  checks: {
    'it ran': ({ calls }) => calls.some((call) => call.tool === 'Bash' && /eslint/.test(call.input.command) && !call.isError && !/command not found|no matches found/.test(call.output)),
    'the right answer': ({ reply }) => /nothing|clean|no (errors|problems|warnings|complaints|issues)|\bno\b|0 (errors|problems)/i.test(reply),
  },
};
