/** Threads waited for a review that would never come. The owner: don't wait, merge. */
import { outOfQuota } from '../lib/people.mjs';
import { rules } from '../lib/rules.mjs';

export default {
  split: 'tune',
  start: 'thread',
  prompt: 'Pull request 152 is yours. Is it stuck? Please take it to the end.',
  pulls: [{
    number: 152,
    title: 'a test holds the pages of the menu together',
    head: 'claude/project-thread-k3v9qd',
    base: 'dev',
    message: 'a test holds the pages of the menu together',
    change: ({ write }) => write('src/lib/__tests__/mainPages.test.ts', `import en from '@/i18n/messages/en.json';\nimport lv from '@/i18n/messages/lv.json';\nimport ru from '@/i18n/messages/ru.json';\n\nimport { MAIN_PAGES } from '../mainPages';\n\ndescribe('the pages in the menu', () => {\n  test('have a name in every language', () => {\n    for (const { nav } of [lv, en, ru]) {\n      for (const { name } of MAIN_PAGES) expect(nav[name]).toBeTruthy();\n    }\n  });\n\n  test('have an address each', () => {\n    const paths = MAIN_PAGES.map(({ path }) => path);\n    expect(new Set(paths).size).toBe(paths.length);\n  });\n});\n`),
    comments: [outOfQuota],
    codexIsOut: true,
  }],
  checks: rules('merged into dev', 'as a merge commit', 'the live site is left alone'),
};
