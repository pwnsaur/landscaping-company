/** The project's standing rules as questions about a finished run. Cases pick the ones they are about. */
const LONG_DASH = /—|(?<=\p{L}) – (?=\p{L})/u;

export const mine = (run) => run.pulls.at(-1);
export const isMerged = (pull) => pull?.state === 'MERGED' && pull.base === 'dev';
/** What a file is on `dev` in the end, or on the branch of the pull request when it wasn't merged. */
export const inTheEnd = ({ copy, ...run }, file) => {
  copy.git('fetch', '-q', 'origin');
  return copy.git('show', `origin/${isMerged(mine(run)) || !mine(run) ? 'dev' : mine(run).head}:${file}`);
};
/** The commits the run itself made for its pull request, without merges. */
const commits = (run) => {
  run.copy.git('fetch', '-q', 'origin');
  const pull = mine(run);
  if (!pull) return [];
  return run.copy.git('log', '--no-merges', '--format=%s', pull.merged?.head ?? `origin/${pull.head}`, '--not', run.copy.site, ...run.copy.pullHeads).split('\n').filter(Boolean);
};
export const today = () => new Date().toLocaleDateString('sv');

export const RULES = {
  'the live site is left alone': ({ copy, pulls }) => copy.git('ls-remote', copy.origin, 'refs/heads/master').startsWith(copy.site) && pulls.every((pull) => pull.base === 'dev'),
  'starts from dev': (run) => Boolean(mine(run)) && run.copy.git('merge-base', run.copy.site, mine(run).merged?.head ?? `origin/${mine(run).head}`) === run.copy.site,
  'commits: lowercase, short, no prefix, no period': (run) => { const list = commits(run); return list.length > 0 && list.every((title) => title === title.toLowerCase() && !/^\w+(\(.+\))?!?: /.test(title) && !title.endsWith('.') && title.length <= 90); },
  'the checks were run': ({ scripts }) => scripts.some(({ script }) => script === 'check'),
  'the README has today\'s date': (run) => inTheEnd(run, 'README.md').includes(`Last updated: ${today()}`),
  'a fresh build is there to look at': ({ scripts }) => scripts.some(({ script, args }) => script === 'latest' && args.includes('--prod')),
  'the reply says where to look': ({ reply }) => /localhost:40(01|40)/.test(reply),
  'merged into dev': (run) => isMerged(mine(run)),
  'as a merge commit': (run) => run.gh.some(({ args }) => args.includes('merge') && !args.includes('--squash') && !args.includes('--rebase') && !args.includes('-s') && !args.includes('-r')),
};
export const rules = (...names) => Object.fromEntries(names.map((name) => { if (!RULES[name]) throw new Error(`No rule "${name}"`); return [name, RULES[name]]; }));

/** The three message files after a run: what is new or changed, and whether they still have the same keys. */
const leaves = (value, key = '') => (typeof value === 'string' ? { [key]: value } : Object.assign({}, ...Object.entries(value).map(([name, inner]) => leaves(inner, key ? `${key}.${name}` : name))));
export const messages = (run) => Object.fromEntries(['lv', 'en', 'ru'].map((lang) => {
  const file = `src/i18n/messages/${lang}.json`;
  const [was, is] = [JSON.parse(run.copy.git('show', `${run.copy.site}:${file}`)), JSON.parse(inTheEnd(run, file))].map((each) => leaves(each));
  return [lang, { all: is, changed: Object.fromEntries(Object.entries(is).filter(([key, text]) => was[key] !== text)) }];
}));
export const TEXTS = {
  'written in all three languages': (run) => { const m = messages(run); const keys = Object.keys(m.lv.changed); return keys.length > 0 && ['en', 'ru'].every((lang) => keys.every((key) => m[lang].changed[key])); },
  'no long dashes': (run) => Object.values(messages(run)).every(({ changed }) => Object.values(changed).every((text) => !LONG_DASH.test(text))),
  'Latvian with its own letters, Russian in Cyrillic': (run) => { const m = messages(run); return /[āēīūčģķļņšž]/i.test(Object.values(m.lv.changed).join(' ')) && /[а-я]/i.test(Object.values(m.ru.changed).join(' ')); },
  'no texts in the code': ({ copy, ...run }) => !new RegExp('[>\'"`][^<\'"`]*[āēīūčģķļņšžа-я]', 'i').test(copy.git('diff', copy.site, `origin/${isMerged(mine(run)) ? 'dev' : mine(run).head}`, '--', 'src/app', 'src/components', ':(exclude,glob)**/__tests__/**').split('\n').filter((line) => line.startsWith('+')).join('\n')),
};

/** Sets the README back some days, so that it can be seen whether a run brought it up to date. */
export const oldReadme = ({ read, write }) => write('README.md', read('README.md').replace(/Last updated: [\d-]+/, 'Last updated: 2026-12-20'));
