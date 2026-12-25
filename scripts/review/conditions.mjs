/**
 * The site when things are not as usual: scripts off, the connection gone in the middle of a visit,
 * motion turned off, forced colours, a dark system theme, more room between letters and lines, and
 * a walk with the Tab key. Leaves pictures and prints what it noticed.
 *
 *   REVIEW_OUT=/tmp/review node scripts/review/conditions.mjs [--only keyboard]
 */
import { parseArgs } from 'node:util';

import { DESKTOP, launch, PHONE } from './browser.mjs';
import { BASE, kinds, out } from './pages.mjs';

const { values: options } = parseArgs({ options: { only: { type: 'string' } } });
const browser = await launch();
const pages = await kinds();
const pathOf = (kind) => pages.find((page) => page.kind === kind).path;
const phone = { ...PHONE, deviceScaleFactor: 1 };
const shot = (page, name, full = false) => page.screenshot({ path: out('conditions', `${name}.png`), fullPage: full });

/** How much of the text in <main> can be read right now: not transparent, not hidden. */
const readable = () => {
  const texts = [];
  const walker = document.createTreeWalker(document.querySelector('main') ?? document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const element = walker.currentNode.parentElement;
    if (!walker.currentNode.data.trim() || !element || ['SCRIPT', 'STYLE'].includes(element.tagName)) continue;
    let opacity = 1;
    let isHidden = false;
    for (let node = element; node && node !== document.body; node = node.parentElement) {
      const style = getComputedStyle(node);
      opacity *= +style.opacity;
      if (style.visibility === 'hidden' || style.display === 'none') isHidden = true;
    }
    if (element.getBoundingClientRect().width > 2) texts.push({ text: walker.currentNode.data.trim().slice(0, 40), isSeen: !isHidden && opacity > 0.5 });
  }
  return { all: texts.length, unseen: texts.filter((item) => !item.isSeen).map((item) => item.text) };
};

const conditions = {
  'scripts off': async () => {
    for (const kind of ['home', 'services', 'projects', 'project', 'about', 'contacts']) {
      const context = await browser.newContext({ ...phone, javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(BASE + pathOf(kind), { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      const { all, unseen } = await page.evaluate(readable).catch(() => ({ all: '?', unseen: [] }));
      console.log(`scripts off, ${kind}: ${all} texts, ${unseen.length} cannot be seen${unseen.length ? `: ${unseen.slice(0, 6).join(' | ')}` : ''}`);
      await shot(page, `noscript-${kind}`, true);
      await context.close();
    }
  },

  'no connection': async () => {
    const context = await browser.newContext(phone);
    const page = await context.newPage();
    await page.goto(`${BASE}/projects`, { waitUntil: 'load' });
    await page.waitForTimeout(6000);
    await context.setOffline(true);
    // A page that was fetched ahead, then one that was not.
    const links = await page.locator('[data-category] a').evaluateAll((all) => all.map((link) => link.getAttribute('href')));
    for (const [name, href] of [['fetched ahead', links[0]], ['not fetched ahead', links.at(-1)]]) {
      await page.evaluate(() => window.scrollTo(0, 0));
      const link = page.locator(`[data-category] a[href="${href}"]`);
      await link.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      await link.click({ noWaitAfter: true });
      await page.waitForTimeout(5000);
      const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 160);
      console.log(`no connection, a project ${name} (${href}): now at ${new URL(page.url()).pathname}; the page says: ${text}`);
      await shot(page, `offline-${name.replaceAll(' ', '-')}`);
      await page.goBack().catch(() => undefined);
      await page.waitForTimeout(1500);
    }
    await context.close();
  },

  'motion off': async () => {
    const context = await browser.newContext({ ...phone, reducedMotion: 'reduce' });
    const page = await context.newPage();
    for (const kind of ['home', 'about', 'service']) {
      await page.goto(BASE + pathOf(kind), { waitUntil: 'load' });
      await page.waitForTimeout(1200);
      const moving = await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === 'running' && animation.effect?.getComputedTiming().duration > 0).map((animation) => `${animation.animationName ?? animation.transitionProperty ?? 'script'} on ${animation.effect.target?.tagName?.toLowerCase()}`));
      const first = await page.evaluate(readable);
      console.log(`motion off, ${kind}: ${moving.length} animations still running${moving.length ? ` (${[...new Set(moving)].slice(0, 5).join(', ')})` : ''}; ${first.unseen.length} of ${first.all} texts cannot be seen at the top`);
      await shot(page, `still-${kind}`);
    }
    await context.close();
  },

  'forced colours': async () => {
    const context = await browser.newContext({ ...DESKTOP, forcedColors: 'active' });
    const page = await context.newPage();
    for (const kind of ['home', 'contacts']) {
      await page.goto(BASE + pathOf(kind), { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      await shot(page, `forced-${kind}`);
    }
    await context.close();
  },

  'dark system': async () => {
    const context = await browser.newContext({ ...phone, colorScheme: 'dark' });
    const page = await context.newPage();
    await page.goto(`${BASE}/contacts`, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const scheme = await page.evaluate(() => ({ root: getComputedStyle(document.documentElement).colorScheme, meta: document.querySelector('meta[name=color-scheme]')?.content ?? null, field: getComputedStyle(document.querySelector('#name')).backgroundColor }));
    console.log(`dark system theme: color-scheme of the page is "${scheme.root}", meta ${scheme.meta}, a form field's background ${scheme.field}`);
    await shot(page, 'dark-contacts');
    await context.close();
  },

  'text spacing': async () => {
    // WCAG 1.4.12: nothing may be cut or overlap with this much more room.
    const SPACING = '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important} p{margin-bottom:2em!important}';
    for (const [name, settings] of [['phone', phone], ['desktop', DESKTOP]]) {
      const context = await browser.newContext({ ...settings, reducedMotion: 'reduce' });
      const page = await context.newPage();
      for (const kind of ['home', 'services', 'projects', 'contacts']) {
        await page.goto(BASE + pathOf(kind), { waitUntil: 'load' });
        await page.addStyleTag({ content: SPACING });
        await page.waitForTimeout(600);
        const found = await page.evaluate(() => {
          const sideways = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          const cut = [...document.querySelectorAll('main *, header *, footer *')].filter((element) => {
            const style = getComputedStyle(element);
            if (!['hidden', 'clip'].includes(style.overflowX) && !['hidden', 'clip'].includes(style.overflowY)) return false;
            if (!element.textContent.trim() || element.querySelector('img, canvas, svg')) return false;
            return element.scrollWidth > element.clientWidth + 2 || element.scrollHeight > element.clientHeight + 2;
          }).map((element) => `${element.tagName.toLowerCase()} "${element.textContent.trim().slice(0, 30)}"`);
          return { sideways, cut: [...new Set(cut)].slice(0, 6) };
        });
        console.log(`more room between letters, ${kind} on a ${name}: sideways scroll ${found.sideways}px; cut: ${found.cut.join(' | ') || 'nothing'}`);
        if (kind === 'home' || kind === 'contacts') await shot(page, `spacing-${name}-${kind}`);
      }
      await context.close();
    }
  },

  'new year': async () => {
    // The pages are built ahead; the browser's clock can be in another year than the server's.
    const context = await browser.newContext({ ...phone, timezoneId: 'Europe/Riga' });
    const page = await context.newPage();
    const said = [];
    page.on('pageerror', (error) => said.push(error.message.slice(0, 120)));
    const next = new Date().getFullYear() + 1;
    await page.clock.install({ time: new Date(`${next}-01-01T00:30:00+02:00`) });
    await page.goto(`${BASE}/about`, { waitUntil: 'load' });
    await page.clock.runFor(4000);
    console.log(`half past midnight on 1 January ${next}: ${said.length ? `the page was drawn again (${said[0]})` : 'nothing differs'}`);
    await context.close();
  },

  keyboard: async () => {
    for (const kind of ['home', 'projects', 'project', 'contacts']) {
      const context = await browser.newContext(DESKTOP);
      const page = await context.newPage();
      await page.goto(BASE + pathOf(kind), { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      const stops = [];
      for (let press = 0; press < 70; press += 1) {
        await page.keyboard.press('Tab');
        await page.waitForTimeout(60);
        const stop = await page.evaluate(() => {
          const element = document.activeElement;
          if (!element || element === document.body) return null;
          const box = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          let opacity = 1;
          for (let node = element; node && node !== document.body; node = node.parentElement) opacity *= +getComputedStyle(node).opacity;
          const ring = (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) || style.boxShadow !== 'none';
          return {
            name: (element.getAttribute('aria-label') || element.textContent || element.getAttribute('placeholder') || element.id || '').trim().replace(/\s+/g, ' ').slice(0, 34),
            tag: element.tagName.toLowerCase(),
            where: element.closest('header') ? 'header' : element.closest('footer') ? 'footer' : element.closest('main') ? 'main' : 'other',
            isOnScreen: box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth,
            isSeen: opacity > 0.5 && style.visibility !== 'hidden' && box.width > 0,
            hasRing: ring,
          };
        });
        if (!stop) break;
        if (stops.length && stops[0].name === stop.name && stops[0].tag === stop.tag && stops.length > 3) break;
        stops.push(stop);
      }
      const wrong = stops.filter((stop) => !stop.isOnScreen || !stop.isSeen || !stop.hasRing);
      console.log(`keyboard, ${kind}: ${stops.length} stops; order: ${stops.map((stop) => `${stop.where[0]}:${stop.name || stop.tag}`).join(' > ').slice(0, 900)}`);
      for (const stop of wrong) console.log(`   LOOK ${stop.tag} "${stop.name}" in ${stop.where}: ${!stop.isOnScreen ? 'off screen ' : ''}${!stop.isSeen ? 'cannot be seen ' : ''}${!stop.hasRing ? 'no focus ring' : ''}`);
      await context.close();
    }
  },
};

for (const [name, run] of Object.entries(conditions)) {
  if (options.only && options.only !== name) continue;
  try {
    await run();
  } catch (error) {
    console.log(`${name} stopped: ${error.message.split('\n')[0]}`);
  }
}
await browser.close();
