/**
 * axe-core (WCAG 2.2 AA and best practices) on every kind of page in every language, on a phone and
 * on a desktop, and on the states a visitor passes through: menu open, photo viewer open, the form
 * with mistakes, the form sent.
 *
 * axe-core is not a dependency of the site. Fetch it into a scratch folder and point to it:
 *   npm pack axe-core && tar -xzf axe-core-*.tgz package/axe.min.js
 *   AXE=/tmp/axe/package/axe.min.js REVIEW_OUT=/tmp/review node scripts/review/a11y.mjs
 */
import { readFileSync } from 'node:fs';

import { DESKTOP, launch, PHONE, standInForMail, walkDown } from './browser.mjs';
import { BASE, kinds, LOCALES, localized, save } from './pages.mjs';

if (!process.env.AXE) throw new Error('Set AXE to the path of axe.min.js.');
const axe = readFileSync(process.env.AXE, 'utf8');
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
  { name: 'menu open', path: '/', only: 'phone', prepare: async (page) => {
    await page.locator('header button').first().click();
    await page.waitForTimeout(900);
  } },
  { name: 'photo viewer open', path: project, prepare: async (page) => {
    await page.locator('main button:has(img)').first().scrollIntoViewIfNeeded();
    await page.locator('main button:has(img)').first().click();
    await page.waitForTimeout(1200);
  } },
  { name: 'form with mistakes', path: '/contacts', prepare: async (page) => {
    await page.locator('#email').fill('not an address');
    await page.locator('form button[type=submit]').click();
    await page.waitForTimeout(400);
  } },
  { name: 'form sent', path: '/contacts', prepare: async (page) => {
    await standInForMail(page);
    await page.locator('#name').fill('Review');
    await page.locator('#email').fill('review@example.com');
    await page.locator('#phone').fill('+371 20000000');
    await page.locator('#message').fill('A message that is never sent anywhere.');
    await page.waitForTimeout(1300);
    await page.locator('form button[type=submit]').click();
    await page.waitForTimeout(1500);
  } },
];

const browser = await launch();
const results = [];

for (const [device, settings] of [['phone', PHONE], ['desktop', DESKTOP]]) {
  for (const state of states) {
    if (state.only && state.only !== device) continue;
    const context = await browser.newContext({ ...settings, reducedMotion: 'reduce' });
    const page = await context.newPage();
    try {
      await page.goto(BASE + state.path, { waitUntil: 'load' });
      await walkDown(page);
      await state.prepare?.(page);
      results.push({ state: state.name, device, path: state.path, ...(await check(page)) });
    } catch (error) {
      results.push({ state: state.name, device, path: state.path, error: error.message.split('\n')[0] });
    }
    await context.close();
  }
}

await browser.close();
save('a11y.json', results);

const rows = results.map(({ state, device, violations = [], incomplete = [], error }) => ({
  state, device,
  violations: error ?? (violations.map(({ id, count }) => `${id}×${count}`).join(', ') || '-'),
  'to check by hand': incomplete.map(({ id, count }) => `${id}×${count}`).join(', ') || '-',
}));
console.table(rows);
