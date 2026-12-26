/**
 * The ways through the site, start to end, on a phone: the walk to a project and back, a change of
 * language in the middle of a page, the menu, addresses that don't exist, and the contact form in every
 * state it can get into.
 * Mail never leaves: reCAPTCHA and `/api/send-mail` are stand-ins (`browser.mjs`).
 *
 * Prints one line per thing it looked at: `ok`, `LOOK` (not what was expected) or `note`, and exits
 * with 1 when there is something to look at. Eight parts run at a time, four on GitHub. One that finds something is
 * tried again by itself, so that a busy computer isn't taken for a fault. GitHub runs it for every
 * pull request (`check.yml`).
 *
 *   REVIEW_OUT=/tmp/review node scripts/review/flows.mjs [--only form,menu]
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { parseArgs } from 'node:util';

import { DESKTOP, launch, PHONE, standInForMail } from './browser.mjs';
import { BASE, kinds, out } from './pages.mjs';

const { values: options } = parseArgs({ options: { only: { type: 'string' } } });
/** What the part that is running has said so far. */
const lines = new AsyncLocalStorage();
const say = (mark, what) => lines.getStore().push({ mark, what });
const expect = (isRight, what, got = '') => say(isRight ? 'ok' : 'LOOK', isRight ? what : `${what}${got !== '' ? ` (got: ${got})` : ''}`);

const browser = await launch();
const pages = await kinds();
const service = pages.find(({ kind }) => kind === 'service').path;

const open = async (path, settings = {}) => {
  const context = await browser.newContext({ ...PHONE, ...settings });
  const page = await context.newPage();
  const said = [];
  page.on('console', (message) => message.type() === 'error' && !/_vercel|status of 404/.test(message.text()) && said.push(message.text().slice(0, 160)));
  page.on('pageerror', (error) => said.push(`uncaught: ${error.message.slice(0, 160)}`));
  await page.goto(BASE + path, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  return { context, page, said };
};
const shot = (page, name) => page.screenshot({ path: out('flows', `${name}.png`) });
const fillForm = async (page, values = {}) => {
  const all = { name: 'Review', email: 'review@example.com', phone: '+371 20000000', message: 'A message that is never sent anywhere.', ...values };
  for (const [id, value] of Object.entries(all)) await page.locator(`#${id}`).fill(value);
};
/** Not `innerText`: that would wait half a minute for a form that has gone. */
const problem = async (page) => (await page.locator('form [role=alert]').allInnerTexts()).join(' ');
const send = (page) => page.locator('form button[type=submit]').click();

const flows = {
  walk: [async () => {
    const { context, page, said } = await open('/');
    await page.locator('main a[href="/projects"]').first().click();
    await page.waitForURL('**/projects');
    expect(true, 'home to projects by the first button');
    const options = page.locator('[role=group] button[aria-pressed]');
    const total = await page.locator('[data-category]').count();
    await options.nth(1).click();
    await page.waitForTimeout(900);
    const shown = await page.locator('[data-category]:visible').count();
    expect(new URL(page.url()).searchParams.has('kategorija') && shown > 0 && shown < total, `filter narrows ${total} projects to ${shown} and is in the address`, page.url());
    await page.evaluate(() => window.scrollTo(0, 300));
    const before = await page.evaluate(() => scrollY);
    const href = await page.locator('[data-category]:visible a').first().getAttribute('href');
    await page.locator('[data-category]:visible a').first().click();
    await page.waitForURL(`**${href}`);
    await page.waitForTimeout(1200);
    expect((await page.locator('h1').count()) === 1, 'project page opens with one h1');
    const thumb = page.locator('main button:has(img)').first();
    await thumb.scrollIntoViewIfNeeded();
    await thumb.click();
    await page.waitForTimeout(900);
    expect(await page.locator('[role=dialog]').isVisible(), 'photo viewer opens as a dialog');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);
    expect((await page.locator('[role=dialog]').count()) === 0, 'Escape closes the viewer');
    expect(await page.evaluate(() => document.activeElement?.tagName === 'BUTTON' && !!document.activeElement.querySelector('img')), 'focus returns to a thumbnail');
    await page.goBack();
    await page.waitForTimeout(1200);
    const after = await page.evaluate(() => scrollY);
    const shownAgain = await page.locator('[data-category]:visible').count();
    expect(new URL(page.url()).searchParams.has('kategorija') && shownAgain === shown, 'Back returns to the filtered list', `${page.url()} ${shownAgain}`);
    expect(Math.abs(after - before) < 4, 'Back returns to the same place', `${before} then ${after}`);
    await page.goBack();
    await page.waitForTimeout(900);
    expect(new URL(page.url()).pathname === '/', 'Back again returns home', page.url());
    expect(said.length === 0, 'no errors in the console on the way', said.join(' | '));
    await context.close();
  }],

  language: [
    ...[['phone', PHONE], ['desktop', DESKTOP]].flatMap(([device, settings]) =>
      ['/', '/services', '/projects', '/about'].flatMap((path) =>
        ['ru', 'en'].map((to) => async () => {
          // What stood on the screen should still stand there in the other language.
          const snapshot = () => [...document.querySelectorAll('main h1, main h2, main h3, main img, main p')].map((element) => Math.round(element.getBoundingClientRect().top));
          const { context, page } = await open(path, settings);
          await page.evaluate(() => window.scrollTo(0, 2200));
          await page.waitForTimeout(900);
          const before = await page.evaluate(snapshot);
          await page.locator(`a[hreflang=${to}]`).first().evaluate((link) => link.click());
          await page.waitForURL(`**/${to}${path === '/' ? '' : path}`);
          await page.waitForTimeout(2000);
          const after = await page.evaluate(snapshot);
          const { height } = page.viewportSize();
          const shifts = before.map((top, index) => ({ top, shift: Math.abs(after[index] - top) })).filter(({ top }) => top > 0 && top < height).map(({ shift }) => shift).sort((a, b) => a - b);
          const middle = shifts[Math.floor(shifts.length / 2)] ?? 0;
          expect(middle <= 30, `${path} on a ${device}, to ${to}: what was on screen stays in place`, `moved ${middle} px`);
          await context.close();
        })
      )
    ),

    async () => {
      const { context, page, said } = await open('/services');
      await page.locator('a[hreflang=ru]').click();
      await page.waitForURL('**/ru/services');
      await page.waitForTimeout(800);
      const cookies = await context.cookies();
      expect(cookies.some(({ name, value }) => name === 'NEXT_LOCALE' && value === 'ru'), 'the choice is remembered in a cookie');
      const fresh = await context.newPage();
      await fresh.goto(`${BASE}/`, { waitUntil: 'load' });
      expect(new URL(fresh.url()).pathname === '/ru', 'a later visit to / leads to the chosen language', fresh.url());
      const deep = await fresh.goto(`${BASE}/projects`, { waitUntil: 'load' });
      say('note', `/projects with the cookie ru opens ${fresh.url()} (${deep.status()})`);
      await fresh.locator('a[hreflang=lv]').click();
      await fresh.waitForTimeout(1200);
      expect(new URL(fresh.url()).pathname === '/projects', 'choosing Latvian again leads to the plain address', fresh.url());
      expect(said.length === 0, 'no errors in the console', said.join(' | '));
      await context.close();
    },
  ],

  menu: [async () => {
    const { context, page, said } = await open('/about');
    const button = page.locator('header button').first();
    await button.click();
    await page.waitForTimeout(900);
    const dialog = page.locator('[role=dialog]');
    expect(await dialog.isVisible(), 'menu opens as a dialog');
    expect(await page.evaluate(() => document.querySelector('[role=dialog]').contains(document.activeElement)), 'focus moves into the menu');
    const stops = [];
    for (let press = 0; press < 12; press += 1) {
      await page.keyboard.press('Tab');
      stops.push(await page.evaluate(() => (document.querySelector('[role=dialog]').contains(document.activeElement) ? 'in' : `out:${document.activeElement.tagName}`)));
    }
    expect(stops.every((stop) => stop === 'in'), 'Tab stays inside the open menu', stops.join(','));
    await shot(page, 'menu-open');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);
    expect((await dialog.count()) === 0, 'Escape closes the menu');
    expect(await page.evaluate(() => document.activeElement?.closest('header') !== null), 'focus returns to the menu button', await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80)));
    await button.click();
    await page.waitForTimeout(700);
    await page.locator('[role=dialog] a[href="/projects"]').click();
    await page.waitForURL('**/projects');
    await page.waitForTimeout(900);
    expect((await dialog.count()) === 0, 'choosing a page closes the menu');
    expect(said.length === 0, 'no errors in the console', said.join(' | '));
    await context.close();
  }],

  // Addresses that don't exist: the page is there before any script, and again when they have run.
  missing: ['/this-page-does-not-exist', '/en/kontakti.html', '/ru/projects/no-such-project', '/services/no-such-service'].map((path) => async () => {
    const context = await browser.newContext({ ...PHONE, javaScriptEnabled: false });
    const page = await context.newPage();
    const answer = await page.goto(BASE + path, { waitUntil: 'load' });
    const title = (await page.locator('h1').allInnerTexts()).join(' ');
    expect(answer.status() === 404 && title.length > 5, `${path}: a 404 that can be read without scripts`, `${answer.status()} "${title}"`);
    expect((await page.locator('meta[name=robots][content*=noindex]').count()) > 0, `${path}: stays out of search results`);
    await context.close();
    const { context: other, page: whole, said } = await open(path);
    expect((await whole.locator('h1').innerText()) === title && said.length === 0, `${path}: the same with scripts, and no errors in the console`, said.join(' | '));
    await other.close();
  }),

  form: [
    // Empty, then each field wrong.
    async () => {
      const { context, page } = await open('/contacts');
      await standInForMail(page);
      await send(page);
      await page.waitForTimeout(400);
      const invalid = await page.locator('[aria-invalid=true]').count();
      expect(invalid === 4, 'sending it empty marks all four fields', invalid);
      expect((await problem(page)).length > 0, 'and says so above the button', await problem(page));
      expect(await page.evaluate(() => document.activeElement?.id === 'name'), 'focus goes to the first field that is wrong');
      const described = await page.evaluate(() => [...document.querySelectorAll('[aria-invalid=true]')].map((field) => document.getElementById(field.getAttribute('aria-describedby') ?? '')?.textContent ?? '(none)'));
      expect(described.every((text) => text && text !== '(none)'), 'each wrong field is tied to its message', described.join(' | '));
      await shot(page, 'form-empty');
      for (const [id, value, isRight] of [
        ['email', 'a@b', false], ['email', 'a b@c.lv', false], ['email', 'vards.uzvards@inbox.lv', true],
        ['phone', '12345', false], ['phone', '+371 20 000 000', true], ['phone', '8 (999) 123-45-67', true], ['phone', 'zvaniet vakarā', false],
        ['name', 'A', false], ['name', 'Ķ', false], ['name', 'Anna-Marija Bērziņa', true],
        ['message', 'Sveiki', false], ['message', 'Gribam sakārtot pagalmu.', true],
      ]) {
        await page.locator(`#${id}`).fill(value);
        await page.locator(`#${id}`).blur();
        await page.waitForTimeout(120);
        const marked = (await page.locator(`#${id}`).getAttribute('aria-invalid')) === 'true';
        expect(marked !== isRight, `${id} "${value}" is ${isRight ? 'accepted' : 'refused'}`);
      }
      await context.close();
    },

    // Sent.
    async () => {
      const { context, page, said } = await open(`/contacts?par=${service.split('/').pop()}`);
      const sent = await standInForMail(page);
      const topic = await page.locator('form').innerText();
      await shot(page, 'form-topic');
      await fillForm(page);
      await page.waitForTimeout(1300);
      await send(page);
      await page.waitForTimeout(1200);
      expect(sent.length === 1, 'one request is made', sent.length);
      say('note', `what is sent: ${JSON.stringify(sent[0])}`);
      expect(sent[0]?.recaptcha === 'review-token', 'the message carries what Google gave the visitor', sent[0]?.recaptcha);
      expect(Boolean(sent[0]?.topic), 'a message begun on a service page carries its topic', topic.slice(0, 60));
      expect(await page.evaluate(() => document.activeElement?.tagName === 'H3' || document.activeElement?.tagName === 'H2'), 'focus moves to the thank-you', await page.evaluate(() => document.activeElement?.tagName));
      await shot(page, 'form-sent');
      expect(said.length === 0, 'no errors in the console', said.join(' | '));
      await context.close();
    },

    // What the server can answer.
    ...[
      ['server says unavailable (500)', { status: 500, body: { success: false, status: 'unavailable' } }, 800],
      ['server refuses fields (422)', { status: 422, body: { success: false, status: 'invalid_fields', errors: { phone: 'invalid' } } }, 800],
      ['server refuses the request (400)', { status: 400, body: { success: false, status: 'invalid_request' } }, 800],
      ['server answers with something else (502 html)', { status: 502, body: 'Bad gateway' }, 800],
      ['no connection', 'offline', 800],
      ['server never answers', 'hang', 16_500],
    ].map(([name, answer, wait]) => async () => {
      const { context, page } = await open('/contacts');
      await standInForMail(page, answer);
      await fillForm(page);
      await page.waitForTimeout(1300);
      await send(page);
      await page.waitForTimeout(wait);
      const text = await problem(page);
      const kept = await page.locator('#message').inputValue().catch(() => '');
      const isBusy = await page.locator('form button[type=submit]').isDisabled().catch(() => true);
      expect(text.length > 10 && kept.length > 10 && !isBusy, `${name}: told plainly, text kept, button free again`, `"${text}" kept=${kept.length} busy=${isBusy}`);
      say('note', `  says: ${text}`);
      await context.close();
    }),

    // Google blocked, and Google that begins and never gets ready: nobody is turned away for that.
    ...[
      ['blocked', (route) => route.abort('blockedbyclient')],
      ['never ready', (route) => route.fulfill({ contentType: 'text/javascript', body: 'window.grecaptcha={ready:function(){},execute:function(){return new Promise(function(){})}};' })],
    ].map(([name, answer]) => async () => {
      const { context, page } = await open('/contacts');
      const sent = await standInForMail(page);
      await page.route('**/recaptcha/**', answer);
      await fillForm(page);
      await page.waitForTimeout(1300);
      await send(page);
      await page.locator('form').waitFor({ state: 'detached', timeout: 9000 }).catch(() => {});
      expect(sent.length === 1 && sent[0].recaptcha === '' && (await page.locator('form').count()) === 0, `reCAPTCHA ${name}: the message goes all the same`, `${sent.length} sent, says "${await problem(page)}"`);
      await context.close();
    }),

    // Twice.
    async () => {
      const { context, page } = await open('/contacts');
      const sent = await standInForMail(page);
      await fillForm(page);
      await page.waitForTimeout(1300);
      await page.locator('form button[type=submit]').dblclick();
      await page.waitForTimeout(1200);
      expect(sent.length === 1, 'a double press sends once', sent.length);
      await context.close();
    },

    // A draft is kept while looking at other pages.
    async () => {
      const { context, page } = await open('/contacts');
      await page.locator('#name').fill('Anna');
      await page.locator('#message').fill('Half a thought about the garden');
      await page.locator('footer a[href="/about"]').click();
      await page.waitForURL('**/about');
      await page.locator('footer a[href="/contacts"]').click();
      await page.waitForURL('**/contacts');
      await page.waitForTimeout(600);
      expect((await page.locator('#message').inputValue()) === 'Half a thought about the garden', 'a half-written message survives a look at another page');
      await context.close();
    },

    // Things in the address that are not a topic.
    ...['<script>alert(1)</script>', '__proto__', 'constructor', 'nav', ''].map((par) => async () => {
      const { context, page, said } = await open(`/contacts?par=${encodeURIComponent(par)}`);
      const text = await page.locator('form').innerText();
      expect(!/alert|function|\[object/.test(text) && said.length === 0, `?par=${par || '(empty)'} is ignored`, `${text.slice(0, 50)} ${said.join('|')}`);
      await context.close();
    }),

    // More than fits.
    async () => {
      const { context, page } = await open('/contacts');
      await page.locator('#message').focus();
      const long = 'A long message about a garden. '.repeat(200);
      await page.keyboard.insertText(long);
      await page.locator('#message').blur();
      const length = (await page.locator('#message').inputValue()).length;
      const told = await page.locator('form [role=alert], form [id$=-error]').allInnerTexts();
      expect(length === long.length && told.some((text) => text.trim()), 'a pasted message longer than the limit is kept whole and the form says so', `${length} of ${long.length} kept, said: ${told.join(' ')}`);
      await context.close();
    },

    // Scripts turned off, and scripts that never arrive.
    ...[['turned off', { javaScriptEnabled: false }, 300], ['lost on the way', {}, 11_000]].map(([name, settings, wait]) => async () => {
      const context = await browser.newContext({ ...PHONE, ...settings });
      const page = await context.newPage();
      await page.route('**/_next/static/**/*.js*', (route) => route.abort());
      await page.goto(`${BASE}/contacts`, { waitUntil: 'load' });
      await page.waitForTimeout(wait);
      expect(await page.locator('form button[type=submit]').isDisabled(), `scripts ${name}: the button cannot be pressed`);
      const told = await page.locator('form p').evaluateAll((all) => all.filter((text) => getComputedStyle(text).visibility === 'visible').map((text) => text.textContent));
      expect(told.length > 1, `scripts ${name}: the form says how to reach Brasika`, told.join(' | '));
      await page.locator('form').scrollIntoViewIfNeeded();
      await shot(page, `form-scripts-${name.replaceAll(' ', '-')}`);
      await context.close();
    }),

    // Written before the page's scripts were ready.
    async () => {
      const context = await browser.newContext(PHONE);
      const page = await context.newPage();
      const sent = await standInForMail(page);
      let letGo;
      const ready = new Promise((resolve) => (letGo = resolve));
      await page.route('**/_next/static/**/*.js*', async (route) => {
        await ready;
        await route.continue();
      });
      await page.goto(`${BASE}/contacts`, { waitUntil: 'commit' });
      await page.locator('#name').fill('Anna');
      await page.locator('#message').fill('Written early, before anything was ready.');
      letGo();
      await page.locator('form button[type=submit]:enabled').waitFor();
      await page.locator('#email').fill('review@example.com');
      const kept = await page.evaluate(() => [document.querySelector('#name').value, document.querySelector('#message').value]);
      expect(kept[0] === 'Anna' && kept[1].startsWith('Written early'), 'what was written before the scripts were ready is kept', kept.join(' | '));
      await page.locator('#phone').fill('+371 20000000');
      await page.waitForTimeout(1300);
      await send(page);
      await page.waitForTimeout(800);
      expect(sent[0]?.name === 'Anna', 'and it is sent', `${await problem(page)} ${JSON.stringify(sent[0])}`);
      await context.close();
    },
  ],
};

/** Runs one part and gives what it said. */
const tried = (run) =>
  lines.run([], async () => {
    try {
      await run();
    } catch (error) {
      say('LOOK', `stopped: ${error.message.split('\n')[0]}`);
    }
    return lines.getStore();
  });

const isWell = (said) => said.every(({ mark }) => mark !== 'LOOK');
const only = options.only?.split(',');
const parts = Object.entries(flows)
  .filter(([name]) => !only || only.includes(name))
  .flatMap(([name, runs]) => runs.map((run) => ({ name, run, said: [] })));

/**
 * Nearly all of a part is waiting for the page, so many go side by side. GitHub's machines are small:
 * with eight, two parts looked wrong there that were right on the second try.
 */
const SIDE_BY_SIDE = process.env.CI ? 4 : 8;
/** The form's parts take the longest (one waits until it gives up), so they begin first. */
const waiting = [...parts].sort((a, b) => Number(b.name === 'form') - Number(a.name === 'form'));
await Promise.all(
  Array.from({ length: SIDE_BY_SIDE }, async () => {
    for (let part = waiting.shift(); part; part = waiting.shift()) part.said = await tried(part.run);
  })
);

for (const part of parts.filter(({ said }) => !isWell(said))) {
  const first = part.said;
  part.said = await tried(part.run);
  if (isWell(part.said)) part.said.push(...first.filter(({ mark }) => mark === 'LOOK').map(({ what }) => ({ mark: 'note', what: `only the first time: ${what}` })));
}

for (const name of new Set(parts.map((part) => part.name))) {
  console.log(`\n== ${name}`);
  for (const { mark, what } of parts.filter((part) => part.name === name).flatMap(({ said }) => said)) console.log(`${mark.padEnd(5)} ${what}`);
}

await browser.close();
if (!parts.every(({ said }) => isWell(said))) process.exitCode = 1;
