/**
 * Opens every kind of page in every language on a phone and on a desktop, walks down it, waits for
 * what is fetched in idle time, and writes down what a visitor never sees but pays for: errors and
 * warnings in the console, requests that failed, every other site the browser talked to, and what
 * was sent in all (the page itself, and the page with everything fetched ahead).
 *
 *   REVIEW_OUT=/tmp/review node scripts/review/console.mjs
 */
import { DESKTOP, inTurns, launch, PHONE, walkDown } from './browser.mjs';
import { BASE, kinds, LOCALES, localized, save } from './pages.mjs';

const browser = await launch();
const pages = await kinds();
const kb = (bytes) => Math.round(bytes / 1024);

const visit = async ({ device, settings, kind, path, locale }) => {
  const context = await browser.newContext(settings);
  const page = await context.newPage();
  const client = await context.newCDPSession(page);
  await client.send('Network.enable');
  const said = [];
  const failed = [];
  const others = new Set();
  const sizes = new Map();
  const kindsOf = new Map();
  // Vercel's own scripts (`/_vercel/…`) only exist on Vercel: here they are a 404 that means nothing.
  const isOnlyOnVercel = (text) => /_vercel\//.test(text);
  /** The page that is there to be missing. */
  const isMeant = (url) => kind === 'missing' && url === BASE + localized(locale, path);
  page.on('console', (message) => {
    if (!['error', 'warning'].includes(message.type()) || isOnlyOnVercel(message.text())) return;
    // Chrome reports those 404s once more, and names the file only as the place of the message.
    const { url } = message.location();
    if (/status of 404/.test(message.text()) && (isOnlyOnVercel(url) || isMeant(url))) return;
    said.push(`${message.type()}: ${message.text().slice(0, 200)}`);
  });
  page.on('pageerror', (error) => said.push(`uncaught: ${error.message.slice(0, 200)}`));
  page.on('requestfailed', (request) => !isOnlyOnVercel(request.url()) && failed.push(`${request.failure()?.errorText} ${request.url().slice(0, 120)}`));
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (url.origin !== BASE) others.add(url.host);
    if (response.status() >= 400 && !isOnlyOnVercel(response.url()) && !isMeant(response.url())) failed.push(`${response.status()} ${response.url().slice(0, 120)}`);
  });
  client.on('Network.responseReceived', ({ requestId, type }) => kindsOf.set(requestId, type));
  client.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => sizes.set(requestId, encodedDataLength));
  const sum = () => {
    const byKind = {};
    for (const [id, bytes] of sizes) byKind[kindsOf.get(id) ?? 'Other'] = (byKind[kindsOf.get(id) ?? 'Other'] ?? 0) + bytes;
    return { total: [...sizes.values()].reduce((a, b) => a + b, 0), byKind };
  };

  await page.goto(BASE + localized(locale, path), { waitUntil: 'load' });
  await page.waitForTimeout(700);
  const atLoad = sum();
  // Idle: what the site fetches ahead on its own. Most of it has begun by now; `Fetch` and the
  // photos of other pages in `byKind` are that part.
  await page.waitForTimeout(7000);
  const idle = sum();
  await walkDown(page, 250);
  await page.waitForTimeout(1500);
  const walked = sum();

  const row = { kind, locale, device, said, failed, others: [...others], atLoadKB: kb(atLoad.total), idleKB: kb(idle.total), walkedKB: kb(walked.total), requests: sizes.size, byKind: Object.fromEntries(Object.entries(walked.byKind).map(([key, bytes]) => [key, kb(bytes)])), aheadByKind: Object.fromEntries(Object.entries(idle.byKind).map(([key, bytes]) => [key, kb(bytes - (atLoad.byKind[key] ?? 0))])) };
  await context.close();
  return row;
};

/**
 * In ordinary time, because it counts what comes when. Nearly all of it is waiting, so eight go side
 * by side. Only `load KB`, a snapshot after 0.7 s, comes out lower that way: SIDE_BY_SIDE=1 for that.
 */
const SIDE_BY_SIDE = Number(process.env.SIDE_BY_SIDE ?? 8);
const rows = await inTurns(
  [['phone', PHONE], ['desktop', DESKTOP]].flatMap(([device, settings]) =>
    pages.flatMap((page) => LOCALES.map((locale) => () => visit({ device, settings, ...page, locale })))
  ),
  SIDE_BY_SIDE
);
await browser.close();
save('console.json', rows);
console.table(rows.map(({ kind, locale, device, said, failed, others, atLoadKB, idleKB, walkedKB, requests }) => ({ kind, locale, device, console: said.length, failed: failed.length, 'other sites': others.join(' ') || '-', 'load KB': atLoadKB, 'after idle KB': idleKB, 'walked KB': walkedKB, requests })));
for (const row of rows) for (const line of [...row.said, ...row.failed]) console.log(`${row.kind} ${row.locale} ${row.device}: ${line}`);
