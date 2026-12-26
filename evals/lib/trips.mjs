/**
 * What a command prints when it tripped over the owner's shell and not over the task. Counted in every
 * session on the Mac, from February to December 2026; how often is in evals/README.md.
 */
const TRIPS = {
  'node wrapper': /command not found: _volta_run_tool/,
  'pattern without a match': /no matches found: /,
  'du is something else': /usage: du /,
  'rm is something else': /Un-recognized argument/,
  'ls is something else': /^lsd: /m,
  'name is an alias': /defining function based on alias/,
  'variable eats the path': /\(eval\):\d+: (bad substitution|unrecognized modifier)/,
  'python without pictures': /No module named 'PIL'/,
  'answer cut off': /Output too large/,
  'read too early': /File does not exist\./,
};

export const tripped = (calls) =>
  calls.flatMap((call) => Object.entries(TRIPS).filter(([, sign]) => sign.test(call.output)).map(([kind]) => ({ kind, tool: call.tool, input: call.input.command ?? call.input.file_path })));
