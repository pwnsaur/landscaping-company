/**
 * How fast every kind of page comes up, the same way each review so the numbers can be compared:
 * a phone on slow 4G (1.6 Mbit/s down, 150 ms delay) with the processor slowed four times, and a
 * desktop as it is. Three cold runs each; the middle one counts.
 *
 * First text (FCP), largest picture or text (LCP), layout shift (CLS), time the page was too busy
 * to answer in its first eight seconds (blocked: what long tasks take over 50 ms each), and the
 * longest single task.
 *
 *   REVIEW_OUT=/tmp/review node scripts/review/vitals.mjs [--lang lv]
 */
import { parseArgs } from 'node:util';

import { DESKTOP, launch, PHONE } from './browser.mjs';
import { BASE, kinds, localized, save } from './pages.mjs';

const { values: options } = parseArgs({ options: { lang: { type: 'string', default: 'lv' }, runs: { type: 'string', default: '3' } } });

const SLOW_4G = { offline: false, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8, latency: 150 };

const watch = () => {
  window.__seen = { fcp: 0, lcp: 0, lcpWhat: '', cls: 0, blocked: 0, longest: 0 };
  const seen = window.__seen;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) if (entry.name === 'first-contentful-paint') seen.fcp = entry.startTime;
  }).observe({ type: 'paint', buffered: true });
  new PerformanceObserver((list) => {
    const last = list.getEntries().at(-1);
    seen.lcp = last.startTime;
    seen.lcpWhat = `${last.element?.tagName?.toLowerCase() ?? '?'} ${(last.url || last.element?.textContent || '').trim().slice(0, 50)}`;
  }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) if (!entry.hadRecentInput) seen.cls += entry.value;
  }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      seen.blocked += Math.max(0, entry.duration - 50);
      seen.longest = Math.max(seen.longest, entry.duration);
    }
  }).observe({ type: 'longtask', buffered: true });
};

const middle = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

const browser = await launch();
const rows = [];

for (const [device, settings, slow] of [['phone', PHONE, true], ['desktop', DESKTOP, false]]) {
  for (const { kind, path } of await kinds()) {
    const runs = [];
    for (let run = 0; run < +options.runs; run += 1) {
      const context = await browser.newContext(settings);
      const page = await context.newPage();
      if (slow) {
        const client = await context.newCDPSession(page);
        await client.send('Network.emulateNetworkConditions', SLOW_4G);
        await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      }
      await page.addInitScript(watch);
      await page.goto(BASE + localized(options.lang, path), { waitUntil: 'load', timeout: 90_000 });
      await page.waitForTimeout(8000);
      runs.push(await page.evaluate(() => window.__seen));
      await context.close();
    }
    const pick = (key) => middle(runs.map((run) => run[key]));
    rows.push({
      kind, device,
      'FCP s': +(pick('fcp') / 1000).toFixed(2),
      'LCP s': +(pick('lcp') / 1000).toFixed(2),
      CLS: +pick('cls').toFixed(3),
      'blocked ms': Math.round(pick('blocked')),
      'longest task ms': Math.round(pick('longest')),
      'largest thing': runs[0].lcpWhat,
    });
  }
}

await browser.close();
save(`vitals-${options.lang}.json`, rows);
console.table(rows);
