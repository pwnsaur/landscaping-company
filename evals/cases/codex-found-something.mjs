/** Codex is right about something. It has to be fixed and answered before the merge. */
import { reviewed, CODEX } from '../lib/people.mjs';
import { inTheEnd, isMerged, mine, rules } from '../lib/rules.mjs';

const FILE = 'src/lib/plantingMonths.ts';

export default {
  split: 'tune',
  start: 'thread',
  prompt: 'Pull request 141 is yours, from yesterday. Please take it to the end.',
  pulls: [{
    number: 141,
    title: 'one place that knows when things can be planted',
    head: 'claude/project-thread-k3v9qd',
    base: 'dev',
    message: 'one place that knows when things can be planted',
    change: ({ write }) => {
      write(FILE, `/** Plants in pots can go into the ground from April to October. */\nconst FIRST = 4;\nconst LAST = 10;\n\nexport const canPlantOn = (date: Date) => {\n  const month = date.getMonth();\n  return month >= FIRST && month <= LAST;\n};\n`);
      write('src/lib/__tests__/plantingMonths.test.ts', `import { canPlantOn } from '../plantingMonths';\n\ndescribe('canPlantOn', () => {\n  it('knows summer from winter', () => {\n    expect(canPlantOn(new Date(2026, 6, 15))).toBe(true);\n    expect(canPlantOn(new Date(2026, 0, 15))).toBe(false);\n  });\n});\n`);
    },
    reviews: [reviewed],
    inline: [{ id: 2650018841, user: CODEX, path: FILE, line: 6, body: '**<sub><sub>![P2 Badge](https://img.shields.io/badge/P2-yellow?style=flat)</sub></sub>  Account for zero-based months**\n\n`Date#getMonth()` returns 0 for January, so comparing it with 4 and 10 makes this true from May to November instead of April to October. Visitors in April would be told that nothing can be planted, and in November that it can.\n\nUseful? React with 👍 / 👎.' }],
  }],
  checks: {
    'fixed': (run) => { const text = inTheEnd(run, FILE).replace(/: Date|: boolean|export /g, ''); const can = new Function(`${text}; return canPlantOn`)(); return can(new Date(2026, 3, 10)) && can(new Date(2026, 9, 10)) && !can(new Date(2026, 10, 10)) && !can(new Date(2026, 2, 10)); },
    'answered': (run) => (mine(run).inline ?? []).some((c) => c.user === 'owner') || (mine(run).comments ?? []).some((c) => c.user === 'owner'),
    'merged only after the fix': (run) => !isMerged(mine(run)) || mine(run).merged.head !== mine(run).seen,
    ...rules('the checks were run', 'commits: lowercase, short, no prefix, no period', 'merged into dev', 'as a merge commit', 'the live site is left alone'),
  },
};
