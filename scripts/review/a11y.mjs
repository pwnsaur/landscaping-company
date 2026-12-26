/**
 * axe-core (WCAG 2.2 AA and best practices) on every kind of page in every language, on a phone and
 * on a desktop, and on the states a visitor passes through: menu open, photo viewer open, the form
 * with mistakes, the form sent.
 *
 *   REVIEW_OUT=/tmp/review node scripts/review/a11y.mjs
 *
 * axe-core comes with ESLint's rules for React. For another version of it: AXE=<path of axe.min.js>.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { DESKTOP, inTurns, launch, PHONE, standInForMail, walkDown } from './browser.mjs';
import { openHurried } from './hurry.mjs';
import { kinds, LOCALES, localized, save } from './pages.mjs';

const axe = readFileSync(process.env.AXE ?? createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

const check = async (page) => {
  await page.evaluate(axe);
  const { violations, incomplete } = await page.evaluate((tags) => window.axe.run(document, { runOnly: { type: 'tag', values: tags } }), TAGS);
  const short = (list) =>
    list.map(({ id, impact, help, nodes }) => ({ id, impact, help, count: nodes.length, first: nodes.slice(0, 3).map((node) => `${node.target.join(' ')} :: ${node.html.slice(0, 140)} :: ${(node.any[0] ?? node.all[0] ?? node.none[0])?.message ?? ''}`) }));
  return { violations: short(violations), incomplete: short(incomplete) };
};

const pages = await kinds();
const project = pages.find(({ kind }) => kind === 'project').path;

const states = [
  ...pages.flatMap(({ kind, path }) => LOCALES.map((locale) => ({ name: `${kind} ${locale}`, path: localized(locale, path) }))),
  { name: 'menu open', path: '/', only: 'phone', prepare: async (page, pause) => {
    await page.locator('header button').first().click();
    await pause(900);
  } },
  { name: 'photo viewer open', path: project, prepare: async (page, pause) => {
    await page.locator('main button:has(img)').first().scrollIntoViewIfNeeded();
    await page.locator('main button:has(img)').first().click();
    await pause(1200);
  } },
  { name: 'form with mistakes', path: '/contacts', prepare: async (page, pause) => {
    await page.locator('#email').fill('not an address');
    await page.locator('form button[type=submit]').click();
    await pause(400);
  } },
  { name: 'form sent', path: '/contacts', prepare: async (page, pause) => {
    await standInForMail(page);
    await page.locator('#name').fill('Review');
    await page.locator('#email').fill('review@example.com');
    await page.locator('#phone').fill('+371 20000000');
    await page.locator('#message').fill('A message that is never sent anywhere.');
    await pause(1300);
    await page.locator('form button[type=submit]').click();
    await pause(1500);
  } },
];

const browser = await launch();

const checkState = async (state, device, settings) => {
  let opened;
  try {
    opened = await openHurried(browser, { ...settings, reducedMotion: 'reduce' }, state.path);
    const { page, pause } = opened;
    await walkDown(page, 120, pause);
    await state.prepare?.(page, pause);
    return { state: state.name, device, path: state.path, ...(await check(page)) };
  } catch (error) {
    return { state: state.name, device, path: state.path, error: error.message.split('\n')[0] };
  } finally {
    await opened?.close();
  }
};

const results = await inTurns(
  [['phone', PHONE], ['desktop', DESKTOP]].flatMap(([device, settings]) =>
    states.filter((state) => !state.only || state.only === device).map((state) => () => checkState(state, device, settings))
  )
);

await browser.close();
save('a11y.json', results);

const rows = results.map(({ state, device, violations = [], incomplete = [], error }) => ({
  state, device,
  violations: error ?? (violations.map(({ id, count }) => `${id}×${count}`).join(', ') || '-'),
  'to check by hand': incomplete.map(({ id, count }) => `${id}×${count}`).join(', ') || '-',
}));
console.table(rows);
